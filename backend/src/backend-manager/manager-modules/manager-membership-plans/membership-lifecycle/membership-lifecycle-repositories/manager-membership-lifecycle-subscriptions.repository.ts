// RESPONSIBILITY: Transactional repository for owned member_subscriptions, membership_change_requests, overview reads, audit, and outbox (Rules 7, 8A.1, 30, 41, 92).
// FLOW: QueryService/Orchestrator -> SubscriptionsRepo -> TENANT_DB (FOR UPDATE locks + branch scoping).
// ARCHITECTURE-EXCEPTION: Rule 75 [cohesive subscription TX writes + global/branch blacklist lock check within 1.5x cap] [2027-06-30]

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { MEMBERSHIP_LIMITS } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';
import {
  MemberSubscriptionEntity,
  MemberSubscriptionStatus,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/member-subscription.entity';
import { MembershipChangeRequestEntity } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/membership-change-request.entity';

import type {
  MembershipAuditEventInput,
  RawMemberOverviewRow,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Owns direct SQL & TypeORM operations for member_subscriptions and membership_change_requests. */
@Injectable()
export class ManagerMembershipSubscriptionsRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries branch members joined with their latest subscription and plan name (read-only). */
  async fetchOverviewRows(gymId: string, branchId: string): Promise<RawMemberOverviewRow[]> {
    const sql = `
      SELECT m."id", m."full_name", m."phone", m."status"::text AS "member_status",
             s."plan_id", p."name" AS "plan_name", s."end_date"::text AS "end_date",
             s."status"::text AS "subscription_status",
             s."freeze_from"::text AS "freeze_from",
             s."freeze_until"::text AS "freeze_until"
      FROM "members" m
      LEFT JOIN LATERAL (
        SELECT ms."plan_id", ms."end_date", ms."status", ms."freeze_from", ms."freeze_until"
        FROM "member_subscriptions" ms
        WHERE ms."member_id" = m."id" AND ms."gym_id" = $1::uuid AND ms."branch_id" = $2::uuid AND ms."deleted_at" IS NULL
        ORDER BY ms."end_date" DESC, ms."created_at" DESC
        LIMIT 1
      ) s ON true
      LEFT JOIN "membership_plans" p ON p."id" = s."plan_id" AND p."gym_id" = $1::uuid AND p."deleted_at" IS NULL
      WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL
      ORDER BY m."full_name" ASC`;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<RawMemberOverviewRow>(await runner.query(sql, [gymId, branchId]));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant business_timezone from tenant_settings. */
  async getTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<{ business_timezone: string }>(
        await runner.query(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`,
          [gymId],
        ),
      );
      return rows[0]?.business_timezone || MEMBERSHIP_LIMITS.DEFAULT_TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Counts active/frozen subscriptions currently referencing a given planId inside TX. */
  async countActiveSubscriptionsForPlan(manager: EntityManager, gymId: string, planId: string): Promise<number> {
    const raw: unknown = await manager.query(
      `SELECT COUNT(*)::int AS "cnt" FROM "member_subscriptions"
       WHERE "gym_id" = $1::uuid AND "plan_id" = $2::uuid AND "deleted_at" IS NULL
         AND "status"::text = ANY(ARRAY['ACTIVE','FROZEN','PENDING']::text[])`,
      [gymId, planId],
    );
    return Number(extractReturningRows<{ cnt: number }>(raw)[0]?.cnt ?? 0);
  }

  /** Locks a branch member row FOR UPDATE and returns id, status, and branch/global blacklist state. */
  async lockMemberById(manager: EntityManager, gymId: string, branchId: string, memberId: string): Promise<{ id: string; status: string; isBlacklisted?: boolean } | null> {
    const raw: unknown = await manager.query(
      `SELECT m."id", m."status"::text AS "status",
              (m."status" = 'BLACKLISTED' OR EXISTS (
                SELECT 1 FROM "member_blacklist_entries" b
                WHERE b."gym_id" = $2::uuid AND b."member_id" = m."id"
                  AND b."is_active" = true AND b."lifted_at" IS NULL AND b."deleted_at" IS NULL
                  AND (b."scope" = 'GLOBAL' OR b."branch_id" = $3::uuid OR b."assigned_branch_ids" @> jsonb_build_array($3::text))
              )) AS "is_blacklisted"
       FROM "members" m
       WHERE m."id" = $1::uuid AND m."gym_id" = $2::uuid AND m."branch_id" = $3::uuid AND m."deleted_at" IS NULL
       FOR UPDATE`,
      [memberId, gymId, branchId],
    );
    const row = extractReturningRows<{ id: string; status: string; is_blacklisted?: boolean }>(raw)[0];
    if (!row) return null;
    return { id: row.id, status: row.status, isBlacklisted: Boolean(row.is_blacklisted) };
  }

  /** Locks the latest non-deleted subscription for a member FOR UPDATE. */
  async lockLatestSubscriptionForMember(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    memberId: string,
  ): Promise<MemberSubscriptionEntity | null> {
    return manager.getRepository(MemberSubscriptionEntity).findOne({
      where: { gymId, branchId, memberId },
      order: { endDate: 'DESC', createdAt: 'DESC' },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts a new member_subscriptions record inside active TX and returns its UUID. */
  async insertSubscription(manager: EntityManager, values: QueryDeepPartialEntity<MemberSubscriptionEntity>): Promise<string> {
    const res = await manager.getRepository(MemberSubscriptionEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Marks an active subscription FROZEN with validated date bounds inside TX. */
  async freezeSubscriptionById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    freezeFrom: string,
    freezeUntil: string,
    actorId: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "member_subscriptions"
       SET "status" = $4::"member_subs_status_enum", "freeze_from" = $5::date, "freeze_until" = $6::date, "actor_id" = $7::uuid, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL AND "status" = 'ACTIVE'::"member_subs_status_enum"
       RETURNING "id"`,
      [gymId, branchId, id, MemberSubscriptionStatus.FROZEN, freezeFrom, freezeUntil, actorId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Supersedes prior ACTIVE subscription and syncs cached_due_minor on renewal (BUG-0267). */
  async supersedeSubscriptionOnRenew(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    subscriptionId: string,
    memberId: string,
    newDueMinor: number,
  ): Promise<void> {
    await manager.query(
      `UPDATE "member_subscriptions" SET "status" = 'EXPIRED'::"member_subs_status_enum", "due_minor" = 0, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "status" IN ('ACTIVE'::"member_subs_status_enum", 'FROZEN'::"member_subs_status_enum", 'EXPIRED'::"member_subs_status_enum", 'PENDING'::"member_subs_status_enum") AND "deleted_at" IS NULL`,
      [subscriptionId, gymId, branchId],
    );
    await manager.query(
      `UPDATE "members" SET "cached_due_minor" = $4::int, "status" = 'ACTIVE'::"members_status_enum", "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL`,
      [memberId, gymId, branchId, newDueMinor],
    );
  }

  /** Updates a member status (and optionally increments cached_due_minor) scoped strictly to caller branch inside TX. */
  async updateMemberStatus(manager: EntityManager, gymId: string, branchId: string, memberId: string, status: 'ACTIVE' | 'FROZEN' | 'INACTIVE', addDueMinor: number = 0): Promise<void> {
    await manager.query(
      `UPDATE "members" SET "status" = $4::"members_status_enum", "cached_due_minor" = GREATEST(0, COALESCE("cached_due_minor", 0) + $5::int), "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL`,
      [memberId, gymId, branchId, status, Math.max(0, Math.trunc(addDueMinor))],
    );
  }

  /** Unfreezes a FROZEN subscription, extends end_date, and clears freeze bounds inside TX. */
  async unfreezeSubscriptionById(
    manager: EntityManager, gymId: string, branchId: string, id: string, newEndDate: string, actorId: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "member_subscriptions"
       SET "status" = $4::"member_subs_status_enum", "end_date" = $5::date, "freeze_from" = NULL, "freeze_until" = NULL, "actor_id" = $6::uuid, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL AND "status" = 'FROZEN'::"member_subs_status_enum"
       RETURNING "id"`,
      [gymId, branchId, id, MemberSubscriptionStatus.ACTIVE, newEndDate, actorId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Cancels an ACTIVE, FROZEN, or PENDING subscription inside TX. */
  async cancelSubscriptionById(
    manager: EntityManager, gymId: string, branchId: string, id: string, actorId: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "member_subscriptions"
       SET "status" = $4::"member_subs_status_enum", "freeze_from" = NULL, "freeze_until" = NULL, "actor_id" = $5::uuid, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
         AND "status" IN ('ACTIVE'::"member_subs_status_enum", 'FROZEN'::"member_subs_status_enum", 'PENDING'::"member_subs_status_enum")
       RETURNING "id"`,
      [gymId, branchId, id, MemberSubscriptionStatus.CANCELLED, actorId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Lists active sibling branches within the same gym for transfer dropdown options. */
  async fetchTargetBranches(gymId: string, excludeBranchId: string): Promise<Array<{ id: string; name: string }>> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<{ id: string; name: string }>(
        await runner.query(
          `SELECT "id", "name" FROM "branches"
           WHERE "gym_id" = $1::uuid AND "id" <> $2::uuid AND "is_active" = true AND "deleted_at" IS NULL
           ORDER BY "name" ASC`,
          [gymId, excludeBranchId],
        ),
      );
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Verifies that a target branch is active inside the caller gym within TX. */
  async existsActiveTargetBranch(manager: EntityManager, gymId: string, branchId: string): Promise<boolean> {
    const raw: unknown = await manager.query(
      `SELECT "id" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, branchId],
    );
    return extractReturningRows<{ id: string }>(raw).length > 0;
  }

  /** Atomically transfers a member and their active/frozen/pending subscriptions to targetBranchId. */
  async transferMemberBranch(
    manager: EntityManager, gymId: string, sourceBranchId: string, targetBranchId: string, memberId: string, actorId: string,
  ): Promise<number> {
    const memRes: unknown = await manager.query(
      `UPDATE "members" SET "branch_id" = $4::uuid, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [memberId, gymId, sourceBranchId, targetBranchId],
    );
    if (extractReturningRows<{ id: string }>(memRes).length === 0) return 0;
    const subRes: unknown = await manager.query(
      `UPDATE "member_subscriptions" SET "branch_id" = $4::uuid, "actor_id" = $5::uuid, "updated_at" = now()
       WHERE "member_id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
         AND "status" IN ('ACTIVE'::"member_subs_status_enum", 'FROZEN'::"member_subs_status_enum", 'PENDING'::"member_subs_status_enum")
       RETURNING "id"`,
      [memberId, gymId, sourceBranchId, targetBranchId, actorId],
    );
    return extractReturningRows<{ id: string }>(subRes).length;
  }

  /** Inserts a new membership_change_requests record inside active TX. */
  async insertChangeRequest(manager: EntityManager, values: QueryDeepPartialEntity<MembershipChangeRequestEntity>): Promise<string> {
    const res = await manager.getRepository(MembershipChangeRequestEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Atomically appends a durable outbox event + redacted audit_logs entry inside active TX. */
  async recordEventAndAudit(manager: EntityManager, input: MembershipAuditEventInput): Promise<void> {
    await manager.getRepository(EventsOutboxEntity).insert({
      eventId: generateUuidV4(), eventName: input.eventName, eventVersion: 1,
      gymId: input.gymId, branchId: input.branchId, aggregateId: input.aggregateId,
      correlationId: input.correlationId, occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
    });
    await manager.getRepository(AuditLogEntity).insert({
      gymId: input.gymId, branchId: input.branchId, actorId: input.actorId, actorRole: input.actorRole,
      action: input.eventName, entityType: input.entityType, entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    });
  }
}
