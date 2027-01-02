// RESPONSIBILITY: Executes locked atomic TENANT_DB writes for daily QR check-in and profile updates with audit & outbox (Rules 8A.1, 22, 30, 92).
// FLOW: MemberAccountOverviewCommandService -> UnitOfWork -> MemberAccountOverviewWriteRepository -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MEMBER_ACCOUNT_OVERVIEW_EVENTS } from '@/backend-member/member-modules/member-account/account-overview/account-overview-constants/member-account-overview.constants';

import type { UpdateMemberSelfProfileDto } from '@/backend-member/member-modules/member-account/account-overview/account-overview-dto/member-account-overview.dto';
import type { MemberQrCheckInPayload } from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository guaranteeing race-safe daily QR check-in and audited self-service updates. */
@Injectable()
export class MemberAccountOverviewWriteRepository {
  /** Locks the member row inside the active TX, deduplicates daily check-in, and records audit + outbox. */
  async checkInDailyLocked(
    manager: EntityManager,
    input: { gymId: string; branchId: string; memberId: string; userId: string; today: string; correlationId: string; ipAddress: string | null },
  ): Promise<MemberQrCheckInPayload> {
    await manager.query(
      `SELECT "id" FROM "members"
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [input.gymId, input.memberId],
    );

    const existing = (await manager.query(
      `SELECT "id", "attendance_date"::text AS "attendance_date", "status"::text AS "status", "check_in_at"
       FROM "attendance_records"
       WHERE "gym_id" = $1::uuid AND "subject_type" = 'MEMBER' AND "subject_id" = $2::uuid
         AND "attendance_date" = $3::date AND "deleted_at" IS NULL
       LIMIT 1`,
      [input.gymId, input.memberId, input.today],
    )) as Array<{ id: string; attendance_date: string; status: string; check_in_at: Date | string | null }>;

    if (existing[0]) {
      return {
        alreadyCheckedIn: true,
        id: existing[0].id,
        date: existing[0].attendance_date,
        status: existing[0].status,
        checkInAt: existing[0].check_in_at,
      };
    }

    const id = generateUuidV4();
    const now = new Date();
    await manager.query(
      `INSERT INTO "attendance_records" (
         "id", "gym_id", "branch_id", "subject_type", "subject_id",
         "attendance_date", "status", "check_in_at", "check_in_method", "session_type"
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, 'MEMBER'::"attend_subject_type_enum", $4::uuid,
         $5::date, 'PRESENT'::"attend_status_enum", $6::timestamptz,
         'QR'::"attend_checkin_method_enum", 'GENERAL'::"attend_session_type_enum"
       )`,
      [id, input.gymId, input.branchId, input.memberId, input.today, now.toISOString()],
    );

    await this.recordAuditAndOutbox(manager, {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.userId,
      action: MEMBER_ACCOUNT_OVERVIEW_EVENTS.ATTENDANCE_QR_CHECKED_IN,
      entityType: 'attendance_records',
      entityId: id,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      meta: { date: input.today, method: 'QR' },
    });

    return {
      alreadyCheckedIn: false,
      id,
      date: input.today,
      status: 'PRESENT',
      checkInAt: now.toISOString(),
    };
  }

  /** Updates safe self-service member fields with redacted audit & outbox; returns false if row missing. */
  async updateSelfProfile(
    manager: EntityManager,
    input: { gymId: string; branchId: string; memberId: string; userId: string; dto: UpdateMemberSelfProfileDto; correlationId: string; ipAddress: string | null },
  ): Promise<boolean> {
    const sets: string[] = [];
    const changedFields: string[] = [];
    const params: unknown[] = [input.gymId, input.memberId];

    const fieldMap: Array<[keyof UpdateMemberSelfProfileDto, string]> = [
      ['phone', 'phone'],
      ['address', 'address'],
      ['emergencyContactName', 'emergency_contact_name'],
      ['emergencyContactPhone', 'emergency_contact_phone'],
      ['bloodGroup', 'blood_group'],
    ];
    for (const [dtoKey, col] of fieldMap) {
      const value = input.dto[dtoKey];
      if (value !== undefined) {
        params.push(value);
        sets.push(`"${col}" = $${params.length}`);
        changedFields.push(dtoKey);
      }
    }

    if (sets.length === 0) {
      return true;
    }

    const raw: unknown = await manager.query(
      `UPDATE "members"
       SET ${sets.join(', ')}, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      params,
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) {
      return false;
    }

    await this.recordAuditAndOutbox(manager, {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.userId,
      action: MEMBER_ACCOUNT_OVERVIEW_EVENTS.PROFILE_UPDATED,
      entityType: 'members',
      entityId: input.memberId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      meta: { updatedFields: changedFields },
    });

    return true;
  }

  private async recordAuditAndOutbox(
    manager: EntityManager,
    input: { gymId: string; branchId: string; actorId: string; action: string; entityType: string; entityId: string; correlationId: string; ipAddress: string | null; meta: Record<string, unknown> },
  ): Promise<void> {
    const now = new Date();
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.action,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.entityId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: input.meta as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: 'MEMBER',
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      oldValue: null,
      newValue: input.meta as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
