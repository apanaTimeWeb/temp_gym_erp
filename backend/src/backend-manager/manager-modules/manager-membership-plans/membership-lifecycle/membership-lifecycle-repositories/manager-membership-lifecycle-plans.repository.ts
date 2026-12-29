// RESPONSIBILITY: Parameterized TENANT_DB repository for membership_plans reads & authorized manager CRUD writes (Rules 7, 39A, 92, 109).
// FLOW: QueryService/Orchestrator -> PlansRepo -> TENANT_DB.membership_plans (entity/DDL owned by admin-billing).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  PLAN_SORT_COLUMN_MAP,
  PlanStatusFilter,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';
import { escapeIlikePattern } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-domain/manager-membership-lifecycle.domain';

import type {
  PlanListFilterInput,
  RawMembershipPlanRow,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';
import type { EntityManager } from 'typeorm';

const PLAN_COLS = `"id", "name", "tier", "price_minor", "price_1_month_minor", "price_3_month_minor", "price_6_month_minor", "price_12_month_minor", "price_custom_minor", "joining_fee_minor", "tax_rate_bps", "pt_sessions_included", "freeze_allowed", "features", "is_active", "currency", "duration_days"`;

/** Repository scoped strictly to verified (gymId, branchId) for membership_plans access. */
@Injectable()
export class ManagerMembershipPlansRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries paginated, filtered, and allowlist-sorted plans visible to the caller branch/gym. */
  async findPaginatedPlans(input: PlanListFilterInput): Promise<{ rows: RawMembershipPlanRow[]; total: number }> {
    const params: unknown[] = [input.gymId, input.branchId];
    const where: string[] = [
      'p."gym_id" = $1::uuid',
      '(p."branch_id" IS NULL OR p."branch_id" = $2::uuid)',
      'p."deleted_at" IS NULL',
    ];
    if (input.search) {
      params.push(`%${escapeIlikePattern(input.search)}%`);
      where.push(`(p."name" ILIKE $${params.length} ESCAPE '\\' OR p."tier"::text ILIKE $${params.length} ESCAPE '\\')`);
    }
    if (input.tier) {
      params.push(input.tier);
      where.push(`p."tier" = $${params.length}::"mem_plans_tier_enum"`);
    }
    if (input.status === PlanStatusFilter.ACTIVE) where.push('p."is_active" = true');
    if (input.status === PlanStatusFilter.INACTIVE) where.push('p."is_active" = false');

    const whereSql = where.join(' AND ');
    const orderCol = PLAN_SORT_COLUMN_MAP[input.sortKey] ?? 'p."name"';
    const orderDir = input.sortDir === 'desc' ? 'DESC' : 'ASC';

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const countRows = extractReturningRows<{ total: number }>(
        await runner.query(`SELECT COUNT(*)::int AS "total" FROM "membership_plans" p WHERE ${whereSql}`, params),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const rows = extractReturningRows<RawMembershipPlanRow>(
        await runner.query(
          `SELECT ${PLAN_COLS} FROM "membership_plans" p WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, p."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
          listParams,
        ),
      );
      return { rows, total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one non-deleted plan scoped to gym/branch (optionally inside an active TX). */
  async findPlanById(
    gymId: string,
    branchId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<RawMembershipPlanRow | null> {
    const sql = `SELECT ${PLAN_COLS} FROM "membership_plans" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND ("branch_id" IS NULL OR "branch_id" = $3::uuid) AND "deleted_at" IS NULL LIMIT 1`;
    if (manager) {
      return extractReturningRows<RawMembershipPlanRow>(await manager.query(sql, [id, gymId, branchId]))[0] ?? null;
    }
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<RawMembershipPlanRow>(await runner.query(sql, [id, gymId, branchId]))[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Inserts a new branch-scoped plan inside the active transaction and returns the inserted row. */
  async insertPlan(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; code: string; name: string; tier: string; durationDays: number;
      priceMinor: number; p1: number; p3: number; p6: number; p12: number; pCustom: number | null;
      joiningFeeMinor: number; taxRateBps: number; ptSessions: number; freezeAllowed: boolean;
      features: string[]; isActive: boolean; currency: string;
    },
  ): Promise<RawMembershipPlanRow> {
    const raw: unknown = await manager.query(
      `INSERT INTO "membership_plans"
         ("gym_id","branch_id","code","name","tier","duration_days","price_minor","price_1_month_minor","price_3_month_minor","price_6_month_minor","price_12_month_minor","price_custom_minor","joining_fee_minor","tax_rate_bps","pt_sessions_included","freeze_allowed","features","is_active","currency")
       VALUES ($1::uuid,$2::uuid,$3,$4,$5::"mem_plans_tier_enum",$6::int,$7::int,$8::int,$9::int,$10::int,$11::int,$12::int,$13::int,$14::int,$15::int,$16::boolean,$17::jsonb,$18::boolean,$19)
       RETURNING ${PLAN_COLS}`,
      [
        input.gymId, input.branchId, input.code, input.name, input.tier, input.durationDays, input.priceMinor,
        input.p1, input.p3, input.p6, input.p12, input.pCustom, input.joiningFeeMinor, input.taxRateBps,
        input.ptSessions, input.freezeAllowed, JSON.stringify(input.features), input.isActive, input.currency,
      ],
    );
    return extractReturningRows<RawMembershipPlanRow>(raw)[0]!;
  }

  /** Updates mutable columns on an existing plan scoped to gym/branch and returns the updated row. */
  async updatePlanById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    sets: string[],
    values: unknown[],
  ): Promise<RawMembershipPlanRow | null> {
    const raw: unknown = await manager.query(
      `UPDATE "membership_plans" SET ${sets.join(', ')}, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND ("branch_id" IS NULL OR "branch_id" = $3::uuid) AND "deleted_at" IS NULL
       RETURNING ${PLAN_COLS}`,
      [id, gymId, branchId, ...values],
    );
    return extractReturningRows<RawMembershipPlanRow>(raw)[0] ?? null;
  }

  /** Soft-deletes a plan strictly scoped to gym/branch. */
  async softDeletePlanById(manager: EntityManager, gymId: string, branchId: string, id: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "membership_plans" SET "deleted_at" = now(), "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND ("branch_id" IS NULL OR "branch_id" = $3::uuid) AND "deleted_at" IS NULL
       RETURNING "id"`,
      [id, gymId, branchId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }
}
