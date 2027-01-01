// RESPONSIBILITY: Shared SQL column list, uniqueness handling, and transactional outbox/audit writers for billing-plans-management (Rules 30, 50, 70).
// FLOW: Plans Read/Write repositories -> shared safe parameterized helpers.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SUPERADMIN_PLANS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';
import { SuperadminPlanConflictException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';

import type { RawPlatformPlanRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';
import type { EntityManager } from 'typeorm';

/** Authoritative column list returned by INSERT/UPDATE/SELECT statements on platform_saas_plans. */
export const PLAN_COLUMNS_SQL = `
  "id", "code", "name", "description", "price_minor", "price_annual_minor",
  "setup_fee_minor", "currency", "member_limit", "max_staff", "branch_limit",
  "db_limit_gb", "binary_limit_gb", "features_json", "is_public", "trial_days",
  "version_number", "is_active", "updated_at"
`;

/** Executes plan INSERT/UPDATE returning one row while translating PG 23505 to HTTP 409. */
export async function execPlanReturningOne(
  manager: EntityManager,
  sql: string,
  params: unknown[],
): Promise<RawPlatformPlanRow | undefined> {
  try {
    const raw: unknown = await manager.query(sql, params);
    return extractReturningRows<RawPlatformPlanRow>(raw)[0];
  } catch (error: unknown) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === '23505') {
      const constraint =
        typeof error === 'object' && error !== null && 'constraint' in error
          ? String((error as { constraint?: unknown }).constraint ?? '')
          : '';
      if (constraint === 'UQ_plat_saas_plans_name_active') {
        throw new SuperadminPlanConflictException(
          'A subscription plan with this name already exists.',
          SUPERADMIN_PLANS_ERROR_CODES.DUPLICATE_NAME,
        );
      }
      throw new SuperadminPlanConflictException(
        'A plan with this code already exists.',
        SUPERADMIN_PLANS_ERROR_CODES.CONFLICT,
      );
    }
    throw error;
  }
}

/** Counts distinct active/trial/past-due gym subscriptions referencing one plan UUID. */
export async function countActivePlanTenants(
  manager: EntityManager,
  planId: string,
): Promise<number> {
  const raw: unknown = await manager.query(
    `SELECT COUNT(DISTINCT "gym_id")::integer AS "cnt"
     FROM "platform_saas_subscriptions"
     WHERE "plan_id" = $1 AND "deleted_at" IS NULL AND "status" IN ('TRIAL', 'ACTIVE', 'PAST_DUE')`,
    [planId],
  );
  return Number(extractReturningRows<{ cnt: string | number }>(raw)[0]?.cnt ?? 0);
}

/** Checks case-insensitive uniqueness of plan name among active non-deleted plans. */
export async function assertUniquePlanName(
  manager: EntityManager,
  name: string,
  excludeId?: string,
): Promise<void> {
  const params: unknown[] = [name.trim()];
  const excludeClause = excludeId ? `AND "id" <> $2` : '';
  if (excludeId) params.push(excludeId);
  const raw: unknown = await manager.query(
    `SELECT "id" FROM "platform_saas_plans"
     WHERE "deleted_at" IS NULL AND LOWER(BTRIM("name")) = LOWER($1) ${excludeClause}
     LIMIT 1`,
    params,
  );
  if (extractReturningRows<{ id: string }>(raw).length > 0) {
    throw new SuperadminPlanConflictException(
      'A subscription plan with this name already exists.',
      SUPERADMIN_PLANS_ERROR_CODES.DUPLICATE_NAME,
    );
  }
}

/** Writes durable transactional outbox event + immutable audit_logs entry inside active TX. */
export async function recordPlanEventAndAudit(
  manager: EntityManager,
  input: {
    eventName: string;
    planId: string;
    actorId: string;
    correlationId: string;
    ipAddress: string | null;
    occurredAt: Date;
    payload: Record<string, unknown>;
  },
): Promise<void> {
  await manager.query(
    `INSERT INTO "events_outbox" (
       "event_id", "event_name", "event_version", "gym_id", "branch_id",
       "aggregate_id", "correlation_id", "occurred_at", "payload", "status", "attempts", "created_at"
     ) VALUES ($1, $2, 1, NULL, NULL, $3, $4, $5, $6::jsonb, 'PENDING', 0, $5)`,
    [
      generateUuidV4(),
      input.eventName,
      input.planId,
      input.correlationId,
      input.occurredAt,
      JSON.stringify(input.payload),
    ],
  );
  await manager.query(
    `INSERT INTO "audit_logs" (
       "gym_id", "branch_id", "actor_id", "actor_role", "action",
       "entity_type", "entity_id", "old_value", "new_value", "correlation_id", "ip_address", "created_at"
     ) VALUES (NULL, NULL, $1, $2, $3, 'platform_saas_plans', $4, NULL, $5::jsonb, $6, $7, $8)`,
    [
      input.actorId,
      UserRole.SUPERADMIN,
      input.eventName,
      input.planId,
      JSON.stringify(input.payload),
      input.correlationId,
      input.ipAddress,
      input.occurredAt,
    ],
  );
}
