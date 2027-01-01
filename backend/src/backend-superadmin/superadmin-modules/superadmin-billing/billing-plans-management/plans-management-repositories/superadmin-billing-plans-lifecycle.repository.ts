// RESPONSIBILITY: Transactional archive and active-tenant-guarded soft-delete on MASTER_DB.platform_saas_plans (Rules 7, 30, 70, 100).
// FLOW: Orchestrator -> UnitOfWork -> LifecycleRepository -> platform_saas_plans + outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import {
  SUPERADMIN_PLANS_ERROR_CODES,
  SUPERADMIN_PLANS_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';
import {
  SuperadminPlanConflictException,
  SuperadminPlanNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import {
  countActivePlanTenants,
  execPlanReturningOne,
  PLAN_COLUMNS_SQL,
  recordPlanEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-audit.utils';

import type { RawPlatformPlanRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';
import type { EntityManager } from 'typeorm';

interface AuditMeta {
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}

/** Lifecycle repository handling archive and guarded soft-delete under row locks. */
@Injectable()
export class SuperadminBillingPlansLifecycleRepository {
  /** Archives a plan (is_active=false) while keeping active/historical subscriptions intact. */
  async archive(
    manager: EntityManager,
    planId: string,
    meta: AuditMeta,
  ): Promise<RawPlatformPlanRow> {
    const lockRaw: unknown = await manager.query(
      `SELECT ${PLAN_COLUMNS_SQL} FROM "platform_saas_plans" WHERE "id" = $1 AND "deleted_at" IS NULL FOR UPDATE`,
      [planId],
    );
    const cur = extractReturningRows<RawPlatformPlanRow>(lockRaw)[0];
    if (!cur) {
      throw new SuperadminPlanNotFoundException();
    }
    if (!cur.is_active) {
      const activeTenants = await countActivePlanTenants(manager, planId);
      return { ...cur, active_tenants: activeTenants };
    }
    const now = new Date();
    const row = await execPlanReturningOne(
      manager,
      `UPDATE "platform_saas_plans"
       SET "is_active" = false, "updated_at" = $2
       WHERE "id" = $1 AND "deleted_at" IS NULL
       RETURNING ${PLAN_COLUMNS_SQL}`,
      [planId, now],
    );
    if (!row) throw new SuperadminPlanNotFoundException();
    const activeTenants = await countActivePlanTenants(manager, planId);
    await recordPlanEventAndAudit(manager, {
      eventName: SUPERADMIN_PLANS_EVENTS.ARCHIVED,
      planId: row.id,
      occurredAt: now,
      payload: { planId: row.id, name: row.name, activeTenants },
      ...meta,
    });
    return { ...row, active_tenants: activeTenants };
  }

  /** Soft-deletes an unused plan; throws 409 when active/trial/past-due subscriptions reference it. */
  async softDelete(manager: EntityManager, planId: string, meta: AuditMeta): Promise<void> {
    const lockRaw: unknown = await manager.query(
      `SELECT "id", "name" FROM "platform_saas_plans" WHERE "id" = $1 AND "deleted_at" IS NULL FOR UPDATE`,
      [planId],
    );
    const cur = extractReturningRows<{ id: string; name: string }>(lockRaw)[0];
    if (!cur) throw new SuperadminPlanNotFoundException();
    const activeTenants = await countActivePlanTenants(manager, planId);
    if (activeTenants > 0) {
      throw new SuperadminPlanConflictException(
        'Cannot delete a plan with active subscriptions. Archive it instead.',
        SUPERADMIN_PLANS_ERROR_CODES.HAS_ACTIVE_TENANTS,
      );
    }
    const now = new Date();
    await manager.query(
      `UPDATE "platform_saas_plans" SET "deleted_at" = $2, "is_active" = false, "updated_at" = $2 WHERE "id" = $1`,
      [planId, now],
    );
    await recordPlanEventAndAudit(manager, {
      eventName: SUPERADMIN_PLANS_EVENTS.DELETED,
      planId: cur.id,
      occurredAt: now,
      payload: { planId: cur.id, name: cur.name },
      ...meta,
    });
  }
}
