// RESPONSIBILITY: Atomic TENANT_DB writes for member CRUD, renewals, payments, outbox, and redacted audit (Rules 8A.1, 20, 30, 53, 109, 119).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> members/member_subscriptions/payments/events_outbox/audit_logs.
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic member create/update/softDelete/renew SQL repo cohesive within 1.5x cap] [2027-03-31]

import { ConflictException, HttpStatus, Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  MANAGER_MEMBERS_EVENTS,
  MANAGER_MEMBERS_LIMITS,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';
import {
  MembersDirectoryConstraintException,
  MembersDirectoryDuplicateException,
  MembersDirectoryNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions';
import { postBalancedMembershipLedger } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-ledger.utils';

import type {
  DbMemberStatus,
  DbPaymentMethod,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

export interface MemberAuditScope {
  gymId: string;
  branchId: string;
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}

export interface CreateMemberWriteInput extends MemberAuditScope {
  memberCode: string;
  fullName: string;
  email: string | null;
  phone: string;
  gender: string | null;
  dateOfBirth: string | null;
  address: string | null;
  aadhaarEncrypted: string | null;
  medicalHistory: string | null;
  joinedDate: string;
  status: DbMemberStatus;
  paidMinor: number;
  dueMinor: number;
  planId: string | null;
  startDate: string;
  endDate: string;
  totalMinor: number;
  paymentMethod: DbPaymentMethod;
}

/** Write repository executing scoped parameterized SQL for member lifecycle writes. */
@Injectable()
export class ManagerMembersDirectoryWriteRepository {
  /** Inserts member + optional initial subscription + optional initial payment + outbox + redacted audit. */
  async createMember(manager: EntityManager, input: CreateMemberWriteInput): Promise<string> {
    const now = new Date();
    if (input.paidMinor < 0 || input.paidMinor > input.totalMinor) {
      throw new MembersDirectoryConstraintException();
    }
    const digits = input.phone.replace(/\D/g, '');
    const last10 = digits.length >= 10 ? digits.slice(-10) : null;
    const blRows = extractReturningRows<{ id: string }>(
      await manager.query(
        `SELECT b."id"
         FROM "member_blacklist_entries" b
         JOIN "members" m ON m."id" = b."member_id" AND m."gym_id" = b."gym_id"
         WHERE b."gym_id" = $1::uuid
           AND b."is_active" = true
           AND b."deleted_at" IS NULL
           AND (b."scope" = 'GLOBAL' OR b."branch_id" = $2::uuid)
           AND (
             ($3::text IS NOT NULL AND RIGHT(REGEXP_REPLACE(m."phone", '\\D', '', 'g'), 10) = $3::text)
             OR m."phone" = $4::text
           )
         LIMIT 1`,
        [input.gymId, input.branchId, last10, input.phone],
      ),
    );
    if (blRows.length > 0) {
      throw new ConflictException({
        message: 'This phone number is blacklisted and cannot be registered.',
        error: 'CONFLICT',
        errorCode: 'MEMBERS.MEMBER.BLACKLISTED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    const dupRows = extractReturningRows<{ id: string }>(
      await manager.query(
        `SELECT "id" FROM "members"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
           AND (
             ($3::text IS NOT NULL AND RIGHT(REGEXP_REPLACE("phone", '\\D', '', 'g'), 10) = $3::text)
             OR "phone" = $4::text
           )
         LIMIT 1`,
        [input.gymId, input.branchId, last10, input.phone],
      ),
    );
    if (dupRows.length > 0) {
      throw new MembersDirectoryDuplicateException();
    }
    const staffRaw: unknown = await manager.query(
      `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [input.gymId, input.actorId],
    );
    const addedByStaffId = extractReturningRows<{ id: string }>(staffRaw)[0]?.id ?? null;
    const raw: unknown = await manager.query(
      `INSERT INTO "members" (
         "gym_id","branch_id","member_code","full_name","email","phone","gender","date_of_birth",
         "address","aadhaar_encrypted","medical_history","joined_date","status","cached_paid_minor",
         "cached_due_minor","currency","added_by","created_at","updated_at"
       ) VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6,$7,$8::date,$9,$10,$11,$12::date,$13::"members_status_enum",$14::int,$15::int,$16,$17::uuid,$18,$18)
       RETURNING "id"`,
      [
        input.gymId, input.branchId, input.memberCode, input.fullName, input.email, input.phone,
        input.gender, input.dateOfBirth, input.address, input.aadhaarEncrypted, input.medicalHistory,
        input.joinedDate, input.status, input.paidMinor, input.dueMinor,
        MANAGER_MEMBERS_LIMITS.DEFAULT_CURRENCY, addedByStaffId, now,
      ],
    );
    const memberId = extractReturningRows<{ id: string }>(raw)[0]?.id ?? '';
    let subscriptionId: string | null = null;
    if (input.planId) {
      const subRaw: unknown = await manager.query(
        `INSERT INTO "member_subscriptions" ("gym_id","branch_id","member_id","plan_id","total_minor","paid_minor","due_minor","currency","start_date","end_date","actor_id","status","created_at","updated_at")
         VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::int,$6::int,$7::int,$8,$9::date,$10::date,$11::uuid,'ACTIVE',$12,$12)
         RETURNING "id"`,
        [input.gymId, input.branchId, memberId, input.planId, input.totalMinor, input.paidMinor, input.dueMinor, MANAGER_MEMBERS_LIMITS.DEFAULT_CURRENCY, input.startDate, input.endDate, input.actorId, now],
      );
      subscriptionId = extractReturningRows<{ id: string }>(subRaw)[0]?.id ?? null;
    }
    if (input.paidMinor > 0) {
      const payRaw: unknown = await manager.query(
        `INSERT INTO "payments" ("gym_id","branch_id","member_id","subscription_id","plan_id","amount_minor","currency","method","status","invoice_number","paid_at","created_at","updated_at")
         VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::int,$7,$8::"payments_method_enum",'PAID',$9,$10,$10,$10)
         RETURNING "id"`,
        [input.gymId, input.branchId, memberId, subscriptionId, input.planId, input.paidMinor, MANAGER_MEMBERS_LIMITS.DEFAULT_CURRENCY, input.paymentMethod, `INV-${input.memberCode}`, now],
      );
      const paymentId = extractReturningRows<{ id: string }>(payRaw)[0]?.id ?? '';
      if (paymentId) {
        await postBalancedMembershipLedger(manager, {
          gymId: input.gymId, branchId: input.branchId, memberId, paymentId,
          amountMinor: input.paidMinor, currency: MANAGER_MEMBERS_LIMITS.DEFAULT_CURRENCY,
          method: input.paymentMethod, narration: `Initial payment for member ${input.memberCode}`,
        });
      }
    }
    await this.recordAudit(manager, MANAGER_MEMBERS_EVENTS.CREATED, memberId, now, input, { memberCode: input.memberCode, status: input.status });
    return memberId;
  }

  /** Partially updates active member row with FOR UPDATE lock and redacted audit (never logs plaintext Aadhaar). */
  async updateMember(
    manager: EntityManager,
    scope: MemberAuditScope,
    id: string,
    fields: Record<string, unknown>,
  ): Promise<void> {
    const now = new Date();
    const sets: string[] = ['"updated_at" = $4'];
    const params: unknown[] = [id, scope.gymId, scope.branchId, now];
    for (const [col, val] of Object.entries(fields)) {
      params.push(val);
      sets.push(col === 'status' ? `"status" = $${params.length}::"members_status_enum"` : `"${col}" = $${params.length}`);
    }
    const raw: unknown = await manager.query(
      `UPDATE "members" SET ${sets.join(', ')}
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      params,
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) throw new MembersDirectoryNotFoundException();
    await this.recordAudit(manager, MANAGER_MEMBERS_EVENTS.UPDATED, id, now, scope, { updatedFields: Object.keys(fields) });
  }

  /** Soft-deletes active member row atomically plus outbox + audit. */
  async softDeleteMember(manager: EntityManager, scope: MemberAuditScope, id: string): Promise<void> {
    const now = new Date();
    const raw: unknown = await manager.query(
      `UPDATE "members" SET "deleted_at" = $4, "updated_at" = $4
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [id, scope.gymId, scope.branchId, now],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) throw new MembersDirectoryNotFoundException();
    await this.recordAudit(manager, MANAGER_MEMBERS_EVENTS.DELETED, id, now, scope, { deleted: true });
  }

  /** Renews membership atomically blocking BLACKLISTED/overpay and superseding prior ACTIVE sub (Rule 119). */
  async renewMember(
    manager: EntityManager,
    scope: MemberAuditScope,
    input: { memberId: string; planId: string; totalMinor: number; paidMinor: number; paymentMethod: DbPaymentMethod; startDate: string; endDate: string },
  ): Promise<void> {
    const now = new Date();
    const lockRaw: unknown = await manager.query(
      `SELECT "status", "cached_due_minor", "cached_paid_minor" FROM "members"
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL FOR UPDATE`,
      [input.memberId, scope.gymId, scope.branchId],
    );
    const locked = extractReturningRows<{ status: DbMemberStatus; cached_due_minor: number; cached_paid_minor: number }>(lockRaw)[0];
    if (!locked) throw new MembersDirectoryNotFoundException();
    if (locked.status === 'BLACKLISTED') {
      throw new ConflictException({
        message: 'Blacklisted members cannot be renewed.',
        error: 'CONFLICT',
        errorCode: 'MEMBERS.MEMBER.BLACKLISTED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    if (input.paidMinor > input.totalMinor) {
      throw new MembersDirectoryConstraintException();
    }

    const priorDue = Math.max(0, Number(locked.cached_due_minor ?? 0));
    const newDue = Math.max(0, priorDue + input.totalMinor - input.paidMinor);
    const newPaid = Math.max(0, Number(locked.cached_paid_minor ?? 0)) + input.paidMinor;

    await manager.query(
      `UPDATE "member_subscriptions" SET "status" = 'EXPIRED', "updated_at" = $4
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "member_id" = $3::uuid
         AND "status" = 'ACTIVE' AND "deleted_at" IS NULL`,
      [scope.gymId, scope.branchId, input.memberId, now],
    );
    await manager.query(
      `UPDATE "members" SET "cached_paid_minor" = $4::int, "cached_due_minor" = $5::int, "status" = 'ACTIVE', "updated_at" = $6
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid`,
      [input.memberId, scope.gymId, scope.branchId, newPaid, newDue, now],
    );
    const subRaw: unknown = await manager.query(
      `INSERT INTO "member_subscriptions" ("gym_id","branch_id","member_id","plan_id","total_minor","paid_minor","due_minor","currency","start_date","end_date","actor_id","status","created_at","updated_at")
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::int,$6::int,$7::int,$8,$9::date,$10::date,$11::uuid,'ACTIVE',$12,$12)
       RETURNING "id"`,
      [scope.gymId, scope.branchId, input.memberId, input.planId, input.totalMinor, input.paidMinor, Math.max(0, input.totalMinor - input.paidMinor), MANAGER_MEMBERS_LIMITS.DEFAULT_CURRENCY, input.startDate, input.endDate, scope.actorId, now],
    );
    const subscriptionId = extractReturningRows<{ id: string }>(subRaw)[0]?.id ?? null;
    if (input.paidMinor > 0) {
      const invoiceNumber = `RNW-${generateUuidV4().slice(0, 8).toUpperCase()}`;
      const payRaw: unknown = await manager.query(
        `INSERT INTO "payments" ("gym_id","branch_id","member_id","subscription_id","plan_id","amount_minor","currency","method","status","invoice_number","paid_at","created_at","updated_at")
         VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::int,$7,$8::"payments_method_enum",'PAID',$9,$10,$10,$10)
         RETURNING "id"`,
        [scope.gymId, scope.branchId, input.memberId, subscriptionId, input.planId, input.paidMinor, MANAGER_MEMBERS_LIMITS.DEFAULT_CURRENCY, input.paymentMethod, invoiceNumber, now],
      );
      const paymentId = extractReturningRows<{ id: string }>(payRaw)[0]?.id ?? '';
      if (paymentId) {
        await postBalancedMembershipLedger(manager, {
          gymId: scope.gymId, branchId: scope.branchId, memberId: input.memberId, paymentId,
          amountMinor: input.paidMinor, currency: MANAGER_MEMBERS_LIMITS.DEFAULT_CURRENCY,
          method: input.paymentMethod, narration: `Renewal payment ${invoiceNumber}`,
        });
      }
    }
    await this.recordAudit(manager, MANAGER_MEMBERS_EVENTS.RENEWED, input.memberId, now, scope, { planId: input.planId, totalMinor: input.totalMinor, paidMinor: input.paidMinor, newDue });
  }

  private async recordAudit(
    manager: EntityManager,
    eventName: string,
    memberId: string,
    now: Date,
    scope: MemberAuditScope,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(), eventName, eventVersion: 1, gymId: scope.gymId, branchId: scope.branchId,
      aggregateId: memberId, correlationId: scope.correlationId, occurredAt: now,
      payload: { memberId, ...payload } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: scope.gymId, branchId: scope.branchId, actorId: scope.actorId, actorRole: UserRole.MANAGER,
      action: eventName, entityType: 'members', entityId: memberId, oldValue: null,
      newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: scope.correlationId, ipAddress: scope.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
