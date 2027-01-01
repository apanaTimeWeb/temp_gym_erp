// RESPONSIBILITY: Concern-split TENANT_DB writes for member payments, diet assignments, and workout assignments (Rules 7, 8A.1, 20, 30).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> AssignmentsRepository -> payments / assigned_diet_plans / assigned_workout_plans.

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
  MembersDirectoryDietNotFoundException,
  MembersDirectoryNotFoundException,
  MembersDirectoryWorkoutNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions';
import { postBalancedMembershipLedger } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-ledger.utils';

import type { MemberAuditScope } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-write.repository';
import type {
  DbPaymentMethod,
  RawPaymentRow,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Concern-split repository handling member payment receipts and diet/workout plan assignments. */
@Injectable()
export class ManagerMembersDirectoryAssignmentsRepository {
  /** Records a settled member payment atomically updating cached paid/due balances under FOR UPDATE lock. */
  async recordPayment(
    manager: EntityManager,
    scope: MemberAuditScope,
    input: { memberId: string; amountMinor: number; method: DbPaymentMethod; notes: string | null },
  ): Promise<RawPaymentRow> {
    const now = new Date();
    if (input.amountMinor <= 0) {
      throw new MembersDirectoryConstraintException();
    }
    const lockRaw: unknown = await manager.query(
      `SELECT m."id", m."status", m."currency", m."cached_due_minor", m."cached_paid_minor",
              (m."status" = 'BLACKLISTED' OR EXISTS (
                SELECT 1 FROM "member_blacklist_entries" b
                WHERE b."gym_id" = $2::uuid AND b."member_id" = m."id"
                  AND b."is_active" = true AND b."lifted_at" IS NULL AND b."deleted_at" IS NULL
                  AND (b."scope" = 'GLOBAL' OR b."branch_id" = $3::uuid OR b."assigned_branch_ids" @> jsonb_build_array($3::text))
              )) AS "is_blacklisted"
       FROM "members" m
       WHERE m."id" = $1::uuid AND m."gym_id" = $2::uuid AND m."branch_id" = $3::uuid AND m."deleted_at" IS NULL FOR UPDATE`,
      [input.memberId, scope.gymId, scope.branchId],
    );
    const locked = extractReturningRows<{
      status: string;
      currency: string | null;
      cached_due_minor: number;
      cached_paid_minor: number;
      is_blacklisted?: boolean;
    }>(lockRaw)[0];
    if (!locked) throw new MembersDirectoryNotFoundException();
    if (locked.status === 'BLACKLISTED' || Boolean(locked.is_blacklisted)) {
      throw new ConflictException({
        message: 'Payments cannot be recorded for blacklisted members.',
        error: 'CONFLICT',
        errorCode: 'MEMBERS.MEMBER.BLACKLISTED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    const currentDueMinor = Math.max(0, Number(locked.cached_due_minor ?? 0));
    if (input.amountMinor > currentDueMinor) {
      throw new MembersDirectoryConstraintException();
    }

    // Settle open member_subscriptions FIFO so Admin sales/pending-payments stays in sync (BUG-0416).
    const openSubs = extractReturningRows<{ id: string; due_minor: number; paid_minor: number; currency: string | null }>(
      await manager.query(
        `SELECT "id", "due_minor", "paid_minor", "currency" FROM "member_subscriptions"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "member_id" = $3::uuid
           AND "deleted_at" IS NULL AND "status" <> 'CANCELLED'::"member_subs_status_enum" AND "due_minor" > 0
         ORDER BY "created_at" ASC, "id" ASC FOR UPDATE`,
        [scope.gymId, scope.branchId, input.memberId],
      ),
    );
    const authoritativeCurrency = openSubs[0]?.currency?.trim() || locked.currency?.trim() || MANAGER_MEMBERS_LIMITS.DEFAULT_CURRENCY;
    let remaining = input.amountMinor;
    const primarySubId = openSubs[0]?.id ?? null;
    for (const sub of openSubs) {
      if (remaining <= 0) break;
      const subDue = Math.max(0, Number(sub.due_minor ?? 0));
      const applied = Math.min(remaining, subDue);
      remaining -= applied;
      await manager.query(
        `UPDATE "member_subscriptions" SET "paid_minor" = "paid_minor" + $4::int, "due_minor" = GREATEST(0, "due_minor" - $4::int), "updated_at" = $5
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid`,
        [sub.id, scope.gymId, scope.branchId, applied, now],
      );
    }

    const invoiceNo = `PAY-${generateUuidV4().slice(0, 8).toUpperCase()}`;
    const insertRaw: unknown = await manager.query(
      `INSERT INTO "payments" ("gym_id","branch_id","member_id","subscription_id","amount_minor","currency","method","status","invoice_number","notes","paid_at","created_at","updated_at")
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::int,$6,$7::"payments_method_enum",'PAID',$8,$9,$10,$10,$10)
       RETURNING "id","amount_minor","paid_at","created_at","method","status","invoice_number"`,
      [scope.gymId, scope.branchId, input.memberId, primarySubId, input.amountMinor, authoritativeCurrency, input.method, invoiceNo, input.notes, now],
    );
    const payment = extractReturningRows<RawPaymentRow>(insertRaw)[0] as RawPaymentRow;
    const newPaid = Math.max(0, Number(locked.cached_paid_minor ?? 0)) + input.amountMinor;
    const newDue = Math.max(0, currentDueMinor - input.amountMinor);
    if (input.amountMinor > 0 && payment.id) {
      await postBalancedMembershipLedger(manager, {
        gymId: scope.gymId, branchId: scope.branchId, memberId: input.memberId, paymentId: payment.id,
        amountMinor: input.amountMinor, currency: authoritativeCurrency,
        method: input.method, narration: input.notes ?? `Payment receipt ${invoiceNo}`,
      });
    }

    await manager.query(
      `UPDATE "members" SET "cached_paid_minor" = $4::int, "cached_due_minor" = $5::int, "updated_at" = $6
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid`,
      [input.memberId, scope.gymId, scope.branchId, newPaid, newDue, now],
    );
    await this.recordAudit(manager, MANAGER_MEMBERS_EVENTS.PAYMENT_RECORDED, input.memberId, now, scope, { paymentId: payment.id, amountMinor: input.amountMinor, method: input.method });
    return payment;
  }

  /** Assigns a diet plan to a member inside caller gym/branch scope. */
  async assignDietPlan(
    manager: EntityManager,
    scope: MemberAuditScope,
    memberId: string,
    dietPlanId: string,
    startDate: string,
  ): Promise<void> {
    await this.assertMemberExists(manager, scope.gymId, scope.branchId, memberId);
    const dietRaw: unknown = await manager.query(
      `SELECT 1 FROM "diet_plans" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [dietPlanId, scope.gymId],
    );
    if (extractReturningRows<Record<string, unknown>>(dietRaw).length === 0) throw new MembersDirectoryDietNotFoundException();

    const now = new Date();
    await manager.query(
      `INSERT INTO "assigned_diet_plans" ("gym_id","member_id","diet_plan_id","start_date","created_at","updated_at")
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::date,$5,$5)`,
      [scope.gymId, memberId, dietPlanId, startDate, now],
    );
    await this.recordAudit(manager, MANAGER_MEMBERS_EVENTS.DIET_ASSIGNED, memberId, now, scope, { dietPlanId });
  }

  /** Assigns a workout plan to a member inside caller gym/branch scope. */
  async assignWorkoutPlan(
    manager: EntityManager,
    scope: MemberAuditScope,
    memberId: string,
    workoutId: string,
    startDate: string,
  ): Promise<void> {
    await this.assertMemberExists(manager, scope.gymId, scope.branchId, memberId);
    const wkRaw: unknown = await manager.query(
      `SELECT 1 FROM "workout_plans" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [workoutId, scope.gymId],
    );
    if (extractReturningRows<Record<string, unknown>>(wkRaw).length === 0) throw new MembersDirectoryWorkoutNotFoundException();

    const now = new Date();
    await manager.query(
      `INSERT INTO "assigned_workout_plans" ("gym_id","member_id","workout_plan_id","start_date","created_at","updated_at")
       VALUES ($1::uuid,$2::uuid,$3::uuid,$4::date,$5,$5)`,
      [scope.gymId, memberId, workoutId, startDate, now],
    );
    await this.recordAudit(manager, MANAGER_MEMBERS_EVENTS.WORKOUT_ASSIGNED, memberId, now, scope, { workoutId });
  }

  private async assertMemberExists(manager: EntityManager, gymId: string, branchId: string, memberId: string): Promise<void> {
    const raw: unknown = await manager.query(
      `SELECT 1 FROM "members" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [memberId, gymId, branchId],
    );
    if (extractReturningRows<Record<string, unknown>>(raw).length === 0) throw new MembersDirectoryNotFoundException();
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
