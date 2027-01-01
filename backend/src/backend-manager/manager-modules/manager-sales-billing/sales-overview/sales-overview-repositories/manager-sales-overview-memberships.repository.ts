// RESPONSIBILITY: Read-only parameterized SQL for pending-payments and all-memberships directories (Rules 7, 21, 53, 63, 71, 109).
// FLOW: QueryService -> MembershipsRepository -> single bounded QueryRunner -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  MANAGER_SALES_OVERVIEW_LIMITS,
  SALES_UNASSIGNED_PLAN_LABEL,
  type SalesMembershipFilterCanonical,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-constants/manager-sales-overview.constants';
import {
  addDaysIso,
  escapeLikePattern,
  toIsoDate,
  toIsoTimestamp,
  toNonNegInt,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-domain/manager-sales-overview.domain';

import type {
  SalesAllMembershipsWireData,
  SalesMemberSnapshotWire,
  SalesPendingPaymentMemberWire,
  SalesPendingPaymentsWireData,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-types/manager-sales-overview.types';
import type { QueryRunner } from 'typeorm';

interface MemberRow {
  id: string; full_name: string; email: string | null; phone: string; gender: string | null; status: string;
  effective_join_date: string | Date | null; created_at: string | Date;
  cached_paid_minor: string | number; cached_due_minor: string | number;
  plan_id: string | null; plan_name: string | null; plan_tier: string | null;
  sub_end_date: string | Date | null; days_overdue?: number | string;
}

/** Concern-split repository serving pending-payments and all-memberships scoped queries on one bounded runner. */
@Injectable()
export class ManagerSalesOverviewMembershipsRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (runner: QueryRunner) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work(runner);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Queries members with cached_due_minor > 0; returns monetary sum as `total` and row count as `totalCount`. */
  async fetchPendingPayments(
    gymId: string, branchId: string, timezone: string, todayDate: string, search: string, page: number, limit: number,
  ): Promise<SalesPendingPaymentsWireData> {
    const baseParams: unknown[] = [gymId, branchId];
    let searchClause = '';
    if (search.trim()) {
      baseParams.push(`%${escapeLikePattern(search.trim())}%`);
      const i = baseParams.length;
      searchClause = ` AND (m."full_name" ILIKE $${i} ESCAPE '\\' OR m."phone" ILIKE $${i} ESCAPE '\\' OR COALESCE(m."email", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(mp."name", '') ILIKE $${i} ESCAPE '\\')`;
    }
    const baseFrom = `
      FROM "members" m
      LEFT JOIN LATERAL (
        SELECT ms."plan_id", ms."start_date", ms."end_date"
        FROM "member_subscriptions" ms
        WHERE ms."member_id" = m."id" AND ms."gym_id" = $1::uuid AND ms."branch_id" = $2::uuid AND ms."deleted_at" IS NULL
        ORDER BY (ms."due_minor" > 0) DESC, ms."end_date" DESC, ms."created_at" DESC LIMIT 1
      ) sub ON TRUE
      LEFT JOIN "membership_plans" mp ON mp."id" = sub."plan_id" AND mp."gym_id" = $1::uuid AND mp."deleted_at" IS NULL
      WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL AND m."cached_due_minor" > 0${searchClause}`;

    const pageParams = [...baseParams, todayDate, timezone, limit, (page - 1) * limit];
    const todayIdx = baseParams.length + 1;
    const tzIdx = baseParams.length + 2;
    const limitIdx = baseParams.length + 3;
    const offsetIdx = baseParams.length + 4;
    return this.withRunner(async (runner) => {
      const aggRaw: unknown = await runner.query(
        `SELECT COALESCE(SUM(m."cached_due_minor"), 0)::bigint AS "total_due_minor", COUNT(*)::int AS "total_count" ${baseFrom}`,
        baseParams,
      );
      const agg = extractReturningRows<{ total_due_minor: string | number; total_count: number }>(aggRaw)[0];
      const total = toNonNegInt(agg?.total_due_minor);
      const totalCount = toNonNegInt(agg?.total_count);
      if (totalCount === 0) return { members: [], total, totalCount, page, limit };

      const rowsRaw: unknown = await runner.query(
        `SELECT m."id", m."full_name", m."email", m."phone", m."gender", m."status",
                to_char(COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $${tzIdx})::date), 'YYYY-MM-DD') AS "effective_join_date",
                m."created_at", m."cached_paid_minor", m."cached_due_minor",
                sub."plan_id", mp."name" AS "plan_name", mp."tier" AS "plan_tier", sub."end_date" AS "sub_end_date",
                GREATEST(0, ($${todayIdx}::date - COALESCE(sub."start_date", m."joined_date", (m."created_at" AT TIME ZONE $${tzIdx})::date))::int) AS "days_overdue"
         ${baseFrom}
         ORDER BY m."cached_due_minor" DESC, m."created_at" DESC
         LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        pageParams,
      );
      const members: SalesPendingPaymentMemberWire[] = extractReturningRows<MemberRow>(rowsRaw).map((r) => ({
        id: r.id, name: r.full_name, email: r.email ?? '', phone: r.phone, gender: r.gender ?? '',
        planId: r.plan_id ?? '', plan: r.plan_name ?? SALES_UNASSIGNED_PLAN_LABEL, status: r.status,
        joinDate: toIsoDate(r.effective_join_date ?? r.created_at), expiryDate: toIsoDate(r.sub_end_date),
        paidAmount: toNonNegInt(r.cached_paid_minor), pendingAmount: toNonNegInt(r.cached_due_minor),
        daysOverdue: toNonNegInt(r.days_overdue), createdAt: toIsoTimestamp(r.created_at),
      }));
      return { members, total, totalCount, page, limit };
    });
  }

  /** Queries member snapshots joined with latest subscription & plan; applies filter/date/search server-side. */
  async fetchAllMemberships(
    gymId: string, branchId: string, timezone: string, todayDate: string, filter: SalesMembershipFilterCanonical,
    search: string, page: number, limit: number, dateFrom?: string, dateTo?: string,
  ): Promise<SalesAllMembershipsWireData> {
    const params: unknown[] = [gymId, branchId];
    let clauses = '';
    if (filter === 'ACTIVE') {
      params.push(todayDate);
      clauses += ` AND m."status" = 'ACTIVE' AND sub."end_date" >= $${params.length}::date`;
    } else if (filter === 'EXPIRED') {
      params.push(todayDate);
      clauses += ` AND sub."end_date" < $${params.length}::date`;
    } else if (filter === 'EXPIRING_SOON') {
      params.push(todayDate, addDaysIso(todayDate, MANAGER_SALES_OVERVIEW_LIMITS.EXPIRING_SOON_DAYS));
      clauses += ` AND sub."end_date" BETWEEN $${params.length - 1}::date AND $${params.length}::date`;
    }
    if (dateFrom && dateTo) {
      params.push(timezone, dateFrom, dateTo);
      const tzWhereIdx = params.length - 2;
      clauses += ` AND COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $${tzWhereIdx})::date) BETWEEN $${params.length - 1}::date AND $${params.length}::date`;
    }
    if (search.trim()) {
      params.push(`%${escapeLikePattern(search.trim())}%`);
      const i = params.length;
      clauses += ` AND (m."full_name" ILIKE $${i} ESCAPE '\\' OR m."phone" ILIKE $${i} ESCAPE '\\' OR COALESCE(m."email", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(mp."name", '') ILIKE $${i} ESCAPE '\\')`;
    }

    const baseFrom = `
      FROM "members" m
      LEFT JOIN LATERAL (
        SELECT ms."plan_id", ms."end_date"
        FROM "member_subscriptions" ms
        WHERE ms."member_id" = m."id" AND ms."gym_id" = $1::uuid AND ms."branch_id" = $2::uuid AND ms."deleted_at" IS NULL
        ORDER BY ms."end_date" DESC, ms."created_at" DESC LIMIT 1
      ) sub ON TRUE
      LEFT JOIN "membership_plans" mp ON mp."id" = sub."plan_id" AND mp."gym_id" = $1::uuid AND mp."deleted_at" IS NULL
      WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL${clauses}`;

    const pageParams = [...params, timezone, limit, (page - 1) * limit];
    const tzSelectIdx = params.length + 1;
    const limitIdx = params.length + 2;
    const offsetIdx = params.length + 3;
    return this.withRunner(async (runner) => {
      const countRaw: unknown = await runner.query(`SELECT COUNT(*)::int AS "total" ${baseFrom}`, params);
      const total = toNonNegInt(extractReturningRows<{ total: number }>(countRaw)[0]?.total);
      if (total === 0) return { members: [], total: 0, page, limit };

      const rowsRaw: unknown = await runner.query(
        `SELECT m."id", m."full_name", m."email", m."phone", m."gender", m."status",
                to_char(COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $${tzSelectIdx})::date), 'YYYY-MM-DD') AS "effective_join_date",
                m."created_at", m."cached_paid_minor", m."cached_due_minor",
                sub."plan_id", mp."name" AS "plan_name", mp."tier" AS "plan_tier", sub."end_date" AS "sub_end_date"
         ${baseFrom}
         ORDER BY m."created_at" DESC, m."full_name" ASC
         LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        pageParams,
      );
      const members: SalesMemberSnapshotWire[] = extractReturningRows<MemberRow>(rowsRaw).map((r) => ({
        id: r.id, name: r.full_name, email: r.email ?? '', phone: r.phone, gender: r.gender ?? '',
        planId: r.plan_id ?? '',
        ...(r.plan_id && r.plan_name ? { plan: { id: r.plan_id, name: r.plan_name, tier: r.plan_tier ?? 'BRONZE' } } : {}),
        status: r.status, joinDate: toIsoDate(r.effective_join_date ?? r.created_at), expiryDate: toIsoDate(r.sub_end_date),
        paidAmount: toNonNegInt(r.cached_paid_minor), pendingAmount: toNonNegInt(r.cached_due_minor),
        createdAt: toIsoTimestamp(r.created_at),
      }));
      return { members, total, page, limit };
    });
  }
}
