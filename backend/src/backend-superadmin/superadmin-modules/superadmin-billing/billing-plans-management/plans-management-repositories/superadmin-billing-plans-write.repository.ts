// RESPONSIBILITY: Transactional create and locked update operations on MASTER_DB.platform_saas_plans (Rules 7, 30, 70, 100).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> platform_saas_plans + outbox + audit_logs.

import { randomBytes } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { SUPERADMIN_PLANS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';
import { buildPlanCode } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-domain/superadmin-billing-plans-management.domain';
import { SuperadminPlanNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import {
  assertUniquePlanName,
  countActivePlanTenants,
  execPlanReturningOne,
  PLAN_COLUMNS_SQL,
  recordPlanEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-audit.utils';

import type { SuperadminPlanCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-create.dto';
import type { SuperadminPlanUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-update.dto';
import type { RawPlatformPlanRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';
import type { EntityManager } from 'typeorm';

interface AuditMeta {
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}

/** Write repository owning atomic plan creation and locked field updates. */
@Injectable()
export class SuperadminBillingPlansWriteRepository {
  /** Inserts a new active SaaS plan with generated unique code, outbox event, and audit row. */
  async create(
    manager: EntityManager,
    dto: SuperadminPlanCreateDto,
    meta: AuditMeta,
  ): Promise<RawPlatformPlanRow> {
    await assertUniquePlanName(manager, dto.name);
    const code = buildPlanCode(dto.name, randomBytes(4).toString('hex'));
    const now = new Date();
    const row = await execPlanReturningOne(
      manager,
      `INSERT INTO "platform_saas_plans" (
         "code", "name", "price_minor", "price_annual_minor", "setup_fee_minor",
         "currency", "billing_cycle", "member_limit", "max_staff", "branch_limit",
         "db_limit_gb", "binary_limit_gb", "features_json", "is_public", "trial_days",
         "version_number", "is_active", "created_at", "updated_at"
       ) VALUES (
         $1, $2, $3::bigint, $4::bigint, $5::bigint,
         $6, 'MONTHLY', $7, $8, $9,
         $10, $11, $12::jsonb, $13, $14,
         1, true, $15, $15
       )
       RETURNING ${PLAN_COLUMNS_SQL}`,
      [
        code,
        dto.name,
        dto.priceMonthly.toString(),
        dto.priceAnnual.toString(),
        dto.setupFee.toString(),
        dto.currency,
        dto.maxMembers,
        dto.maxStaff,
        dto.maxBranches ?? 1,
        dto.dbLimitGb ?? null,
        dto.binaryLimitGb ?? null,
        JSON.stringify(dto.features),
        dto.isPublic,
        dto.trialDays,
        now,
      ],
    );
    if (!row) throw new SuperadminPlanNotFoundException();
    await recordPlanEventAndAudit(manager, {
      eventName: SUPERADMIN_PLANS_EVENTS.CREATED,
      planId: row.id,
      occurredAt: now,
      payload: { planId: row.id, code: row.code, name: row.name, currency: row.currency },
      ...meta,
    });
    return { ...row, active_tenants: 0 };
  }

  /** Locks active/archived plan row, updates supplied fields, and increments version_number atomically. */
  async update(
    manager: EntityManager,
    planId: string,
    dto: SuperadminPlanUpdateDto,
    meta: AuditMeta,
  ): Promise<RawPlatformPlanRow> {
    const lockRaw: unknown = await manager.query(
      `SELECT ${PLAN_COLUMNS_SQL} FROM "platform_saas_plans" WHERE "id" = $1 AND "deleted_at" IS NULL FOR UPDATE`,
      [planId],
    );
    const cur = extractReturningRows<RawPlatformPlanRow>(lockRaw)[0];
    if (!cur) throw new SuperadminPlanNotFoundException();
    if (dto.name !== undefined) await assertUniquePlanName(manager, dto.name, planId);

    const now = new Date();
    const row = await execPlanReturningOne(
      manager,
      `UPDATE "platform_saas_plans"
       SET "name" = $2, "price_minor" = $3::bigint, "price_annual_minor" = $4::bigint,
           "setup_fee_minor" = $5::bigint, "currency" = $6, "member_limit" = $7,
           "max_staff" = $8, "branch_limit" = $9, "db_limit_gb" = $10,
           "binary_limit_gb" = $11, "features_json" = $12::jsonb, "is_public" = $13,
           "trial_days" = $14, "version_number" = "version_number" + 1, "updated_at" = $15
       WHERE "id" = $1 AND "deleted_at" IS NULL
       RETURNING ${PLAN_COLUMNS_SQL}`,
      [
        planId,
        dto.name ?? cur.name,
        dto.priceMonthly !== undefined ? dto.priceMonthly.toString() : String(cur.price_minor),
        dto.priceAnnual !== undefined ? dto.priceAnnual.toString() : String(cur.price_annual_minor),
        dto.setupFee !== undefined ? dto.setupFee.toString() : String(cur.setup_fee_minor),
        dto.currency ?? cur.currency,
        dto.maxMembers ?? Number(cur.member_limit),
        dto.maxStaff ?? Number(cur.max_staff),
        dto.maxBranches ?? Number(cur.branch_limit),
        dto.dbLimitGb !== undefined ? dto.dbLimitGb : cur.db_limit_gb,
        dto.binaryLimitGb !== undefined ? dto.binaryLimitGb : cur.binary_limit_gb,
        JSON.stringify(dto.features ?? cur.features_json),
        dto.isPublic ?? cur.is_public,
        dto.trialDays ?? Number(cur.trial_days),
        now,
      ],
    );
    if (!row) throw new SuperadminPlanNotFoundException();
    const activeTenants = await countActivePlanTenants(manager, planId);
    await recordPlanEventAndAudit(manager, {
      eventName: SUPERADMIN_PLANS_EVENTS.UPDATED,
      planId: row.id,
      occurredAt: now,
      payload: { planId: row.id, name: row.name, version: Number(row.version_number) },
      ...meta,
    });
    return { ...row, active_tenants: activeTenants };
  }
}
