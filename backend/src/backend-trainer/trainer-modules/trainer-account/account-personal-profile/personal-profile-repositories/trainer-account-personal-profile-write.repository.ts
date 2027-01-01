// RESPONSIBILITY: Executes locked TENANT_DB self-profile updates, trainer_profiles upserts, outbox events, and redacted audit logs (Rules 8A.1, 30, 35, 39A, 41, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> staff + trainer_profiles + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { maskPhone } from '@/core/utils/sanitization.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_PERSONAL_PROFILE_EVENTS } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-constants/trainer-account-personal-profile.constants';
import { TrainerAccountPersonalProfileNotFoundException } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-exceptions/trainer-account-personal-profile.exceptions';

import type {
  TrainerProfileJoinedRow,
  TrainerProfilePersistenceUpdate,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-types/trainer-account-personal-profile.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedStaffRow {
  readonly id: string;
  readonly primary_branch_id: string;
  readonly branch_id: string | null;
  readonly full_name: string;
  readonly phone: string;
  readonly bank_name: string | null;
  readonly ifsc_code: string | null;
  readonly bank_account_encrypted: string | null;
  readonly upi_id_encrypted: string | null;
}

const LOCK_STAFF_SQL = `
  SELECT "id", "primary_branch_id", "branch_id", "full_name", "phone",
         "bank_name", "ifsc_code", "bank_account_encrypted", "upi_id_encrypted"
  FROM "staff"
  WHERE "user_id" = $1::uuid AND "gym_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL
    AND (
      $3::uuid IS NULL OR "primary_branch_id" = $3::uuid OR "branch_id" = $3::uuid
      OR EXISTS (
        SELECT 1 FROM "branch_staff" bs
        WHERE bs."staff_id" = "staff"."id" AND bs."gym_id" = "staff"."gym_id"
          AND bs."branch_id" = $3::uuid AND bs."deleted_at" IS NULL
      )
    )
  FOR UPDATE
`;

const UPDATE_STAFF_SQL = `
  UPDATE "staff"
  SET "full_name" = $3, "phone" = $4, "bank_name" = $5, "ifsc_code" = $6,
      "bank_account_encrypted" = $7, "upi_id_encrypted" = $8, "updated_at" = $9
  WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
  RETURNING "id"
`;

const UPSERT_EXTENSION_SQL = `
  INSERT INTO "trainer_profiles" (
    "gym_id", "branch_id", "staff_id", "specialization", "bio",
    "experience_years", "account_holder_name", "updated_at"
  )
  VALUES ($1::uuid, $2::uuid, $3::uuid, $4::jsonb, $5, $6, $7, $8)
  ON CONFLICT ("gym_id", "staff_id") WHERE "deleted_at" IS NULL
  DO UPDATE SET
    "branch_id" = EXCLUDED."branch_id",
    "specialization" = EXCLUDED."specialization",
    "bio" = EXCLUDED."bio",
    "experience_years" = EXCLUDED."experience_years",
    "account_holder_name" = EXCLUDED."account_holder_name",
    "updated_at" = EXCLUDED."updated_at"
`;

/** Concern-split write repository owning locked TENANT_DB self-profile persistence (Rules 7, 41, 99). */
@Injectable()
export class TrainerAccountPersonalProfileWriteRepository {
  /** Acquires a pessimistic FOR UPDATE lock on the caller's active TENANT_DB.staff row (Rule 41). */
  async lockStaffRowOrThrow(
    manager: EntityManager,
    userId: string,
    gymId: string,
    branchId: string | null,
  ): Promise<LockedStaffRow> {
    const rows = (await manager.query(LOCK_STAFF_SQL, [userId, gymId, branchId])) as LockedStaffRow[];
    if (!rows[0]) throw new TrainerAccountPersonalProfileNotFoundException();
    return rows[0];
  }

  /** Persists staff self-profile, upserts trainer_profiles, and writes outbox + redacted audit atomically. */
  async applyProfileUpdate(
    manager: EntityManager,
    current: LockedStaffRow,
    existingJoined: TrainerProfileJoinedRow,
    input: TrainerProfilePersistenceUpdate,
  ): Promise<void> {
    const now = new Date();
    const updatedRaw: unknown = await manager.query(UPDATE_STAFF_SQL, [
      current.id, input.scope.gymId, input.fullName, input.phone, input.bankName,
      input.ifscCode, input.bankAccountEncrypted, input.upiIdEncrypted, now,
    ]);
    if (extractReturningRows<{ id: string }>(updatedRaw).length === 0) {
      throw new TrainerAccountPersonalProfileNotFoundException();
    }

    const branchId = current.branch_id ?? current.primary_branch_id;
    await manager.query(UPSERT_EXTENSION_SQL, [
      input.scope.gymId, branchId, current.id, JSON.stringify(input.specialization),
      input.bio, input.experienceYears, input.accountHolderName, now,
    ]);
    await this.insertOutboxAndAudit(manager, current, branchId, existingJoined, input, now);
  }

  private async insertOutboxAndAudit(
    manager: EntityManager,
    current: LockedStaffRow,
    branchId: string,
    existingJoined: TrainerProfileJoinedRow,
    input: TrainerProfilePersistenceUpdate,
    now: Date,
  ): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: TRAINER_PERSONAL_PROFILE_EVENTS.PROFILE_UPDATED,
      eventVersion: 1,
      gymId: input.scope.gymId,
      branchId,
      aggregateId: current.id,
      correlationId: input.scope.correlationId,
      occurredAt: now,
      payload: {
        staffId: current.id,
        userId: input.scope.userId,
        fieldsChanged: [...input.fieldsChanged],
        bankAccountUpdated: input.bankAccountUpdated,
        upiIdUpdated: input.upiIdUpdated,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.scope.gymId,
      branchId,
      actorId: input.scope.userId,
      actorRole: UserRole.TRAINER,
      action: TRAINER_PERSONAL_PROFILE_EVENTS.PROFILE_UPDATED,
      entityType: 'trainer_profiles',
      entityId: current.id,
      oldValue: {
        fullName: current.full_name,
        phone: maskPhone(current.phone),
        experienceYears: existingJoined.experience_years,
        bankName: current.bank_name,
        ifscCode: current.ifsc_code,
        hasBankAccount: Boolean(current.bank_account_encrypted),
        hasUpiId: Boolean(current.upi_id_encrypted),
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: {
        fullName: input.fullName,
        phone: maskPhone(input.phone),
        experienceYears: input.experienceYears,
        bankName: input.bankName,
        ifscCode: input.ifscCode,
        bankAccountUpdated: input.bankAccountUpdated,
        upiIdUpdated: input.upiIdUpdated,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.scope.correlationId,
      ipAddress: input.scope.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
