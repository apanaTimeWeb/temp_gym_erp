// RESPONSIBILITY: Scoped read-only SQL queries for payrolls, salary_advances, staff, and coaching_sessions (Rules 0G, 21, 39A, 92, 109).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB parameterized SQL (zero sibling imports).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { EntityManager } from 'typeorm';
import type {
  TrainerEarningsSortDirection,
  TrainerEarningsSortField,
  TrainerEarningsStatusFilter,
  TrainerEarningsTypeFilter,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';
import type {
  RawEarningsKpiRow,
  RawEarningsStaffRow,
  RawPayrollHistoryRow,
  RawPayrollPendingRow,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';

const STATUS_TO_DB: Record<Exclude<TrainerEarningsStatusFilter, 'ALL'>, 'PENDING' | 'PARTIAL' | 'PAID'> = {
  pending: 'PENDING',
  processing: 'PARTIAL',
  settled: 'PAID',
};

const SORT_ALLOWLIST: Record<TrainerEarningsSortField, string> = {
  date: `COALESCE("paid_at"::date, to_date("period_month" || '-01', 'YYYY-MM-DD'))`,
  description: `"period_month"`,
  amount: `"total_minor"`,
  type: `"period_month"`,
  status: `"status"::text`,
};

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Read-only repository enforcing gym_id, branch_id, staff_id, and deleted_at IS NULL on all financial reads. */
@Injectable()
export class TrainerEarningsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff profile and bank-on-file boolean (never exposes ciphertext). */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawEarningsStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "primary_branch_id", "currency", ("bank_account_encrypted" IS NOT NULL) AS "has_bank_account"
       FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawEarningsStaffRow[];
    return rows[0] ?? null;
  }

  /** Aggregates authoritative minor-unit earnings & pending payouts from TENANT_DB.payrolls. */
  async findEarningsKpis(gymId: string, branchId: string | null, staffId: string, startDate: string | null, endDate: string | null): Promise<RawEarningsKpiRow | undefined> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId];
    const filters: string[] = [`"gym_id" = $1::uuid`, `"staff_id" = $2::uuid`, `"deleted_at" IS NULL`];
    if (branchId) { params.push(branchId); filters.push(`"branch_id" = $${params.length}::uuid`); }
    if (startDate) { params.push(startDate.slice(0, 7)); filters.push(`"period_month" >= $${params.length}`); }
    if (endDate) { params.push(endDate.slice(0, 7)); filters.push(`"period_month" <= $${params.length}`); }
    const rows = (await ds.manager.query(
      `SELECT COALESCE(SUM("paid_minor"), 0)::bigint AS "total_earnings_minor",
              COALESCE(SUM("pending_minor") FILTER (WHERE "status" IN ('PENDING'::payrolls_status_enum, 'PARTIAL'::payrolls_status_enum)), 0)::bigint AS "pending_payouts_minor",
              MAX("currency") AS "currency"
       FROM "payrolls" WHERE ${filters.join(' AND ')}`,
      params,
    )) as RawEarningsKpiRow[];
    return rows[0];
  }

  /** Counts authoritative COMPLETED coaching sessions for this trainer. */
  async countCompletedSessions(gymId: string, branchId: string | null, staffId: string, startDate: string | null, endDate: string | null): Promise<number> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId];
    const filters: string[] = [`"gym_id" = $1::uuid`, `"trainer_staff_id" = $2::uuid`, `"status" = 'COMPLETED'::coach_sess_status_enum`, `"deleted_at" IS NULL`];
    if (branchId) { params.push(branchId); filters.push(`"branch_id" = $${params.length}::uuid`); }
    if (startDate) { params.push(startDate); filters.push(`"scheduled_at"::date >= $${params.length}::date`); }
    if (endDate) { params.push(endDate); filters.push(`"scheduled_at"::date <= $${params.length}::date`); }
    const rows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "coaching_sessions" WHERE ${filters.join(' AND ')}`,
      params,
    )) as Array<{ total: number }>;
    return Number(rows[0]?.total ?? 0);
  }

  /** Lists unpaid/partially-paid payroll runs for pending payouts panel. */
  async findPendingPayrolls(gymId: string, branchId: string | null, staffId: string): Promise<RawPayrollPendingRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId];
    const branchClause = branchId ? `AND "branch_id" = $3::uuid` : '';
    if (branchId) params.push(branchId);
    return (await ds.manager.query(
      `SELECT "id", "period_month", "pending_minor", "currency", "status"::text AS "status"
       FROM "payrolls"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL ${branchClause}
         AND "pending_minor" > 0 AND "status" IN ('PENDING'::payrolls_status_enum, 'PARTIAL'::payrolls_status_enum)
       ORDER BY "period_month" ASC, "created_at" ASC`,
      params,
    )) as RawPayrollPendingRow[];
  }

  /** Lists paginated payroll history with server-side filters, search & allowlisted sort. */
  async findHistoryPage(input: {
    gymId: string;
    branchId: string | null;
    staffId: string;
    startDate: string | null;
    endDate: string | null;
    search?: string;
    status?: TrainerEarningsStatusFilter;
    type?: TrainerEarningsTypeFilter;
    sortBy: TrainerEarningsSortField;
    sortDirection: TrainerEarningsSortDirection;
    page: number;
    limit: number;
  }): Promise<{ rows: RawPayrollHistoryRow[]; total: number }> {
    if (input.type && input.type !== 'ALL' && input.type !== 'Commission') return { rows: [], total: 0 };
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [input.gymId, input.staffId];
    const filters: string[] = [`"gym_id" = $1::uuid`, `"staff_id" = $2::uuid`, `"deleted_at" IS NULL`];
    if (input.branchId) { params.push(input.branchId); filters.push(`"branch_id" = $${params.length}::uuid`); }
    if (input.startDate) { params.push(input.startDate.slice(0, 7)); filters.push(`"period_month" >= $${params.length}`); }
    if (input.endDate) { params.push(input.endDate.slice(0, 7)); filters.push(`"period_month" <= $${params.length}`); }
    if (input.status && input.status !== 'ALL') { params.push(STATUS_TO_DB[input.status]); filters.push(`"status" = $${params.length}::payrolls_status_enum`); }
    if (input.search) { params.push(`%${escapeLikePattern(input.search)}%`); filters.push(`("period_month" ILIKE $${params.length} ESCAPE '\\' OR COALESCE("reference_code", '') ILIKE $${params.length} ESCAPE '\\')`); }
    const whereClause = filters.join(' AND ');
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "payrolls" WHERE ${whereClause}`,
      params,
    )) as Array<{ total: number }>;
    const sortExpr = SORT_ALLOWLIST[input.sortBy];
    const dir = input.sortDirection === 'asc' ? 'ASC' : 'DESC';
    const dataParams = [...params, input.limit, (input.page - 1) * input.limit];
    const rows = (await ds.manager.query(
      `SELECT "id", "period_month", "total_minor", "paid_minor", "pending_minor", "currency",
              "status"::text AS "status", "paid_at", "reference_code", "created_at"
       FROM "payrolls" WHERE ${whereClause}
       ORDER BY ${sortExpr} ${dir}, "created_at" DESC, "id" DESC
       LIMIT $${dataParams.length - 1}::int OFFSET $${dataParams.length}::int`,
      dataParams,
    )) as RawPayrollHistoryRow[];
    return { rows, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Checks whether trainer already has an open PENDING salary advance request. */
  async hasPendingAdvanceRequest(gymId: string, staffId: string, manager?: EntityManager): Promise<boolean> {
    const runner = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource()).manager;
    const rows = (await runner.query(
      `SELECT 1 FROM "salary_advances"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid
         AND "status" = 'PENDING'::salary_advances_status_enum AND "deleted_at" IS NULL
       LIMIT 1`,
      [gymId, staffId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0;
  }
}
