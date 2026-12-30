// RESPONSIBILITY: Rule 118 net-revenue summary aggregates, method breakdown, 6-month P&L series, and defaulters (Rules 7, 21, 71, 109, 118).
// FLOW: QueryService -> SummaryRepository -> TENANT_DB (payments, payment_refunds, expenses, members, member_subscriptions).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  FINANCE_SETTLED_PAYMENT_STATUSES,
  FINANCE_SETTLED_REFUND_STATUSES,
  MANAGER_FINANCE_LIMITS,
  type FinanceFePaymentMethod,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';
import {
  mapDbMethodToFe,
  shiftMonthPrefix,
  toSafeInt,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-domain/manager-finance-payments-and-summary.domain';

import type {
  DbPaymentMethod,
  RawFinanceDefaulterRow,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-types/manager-finance-payments-and-summary.types';

export interface SummaryAggregateResult {
  totalGrossMinor: number; monthlyGrossMinor: number; gstCollectedMinor: number; totalPayments: number;
  totalRefundsMinor: number; monthlyRefundsMinor: number; pendingAmountMinor: number;
  revenueByMethod: Record<FinanceFePaymentMethod, number>;
  monthlyData: Array<{ month: string; revenue: number; expenses: number }>;
  defaulters: RawFinanceDefaulterRow[]; todayDate: string;
}

function appendDateBounds(expr: string, params: unknown[], from?: string, to?: string): string {
  const parts: string[] = [];
  if (from) { params.push(from); parts.push(`${expr} >= $${params.length}`); }
  if (to) { params.push(to); parts.push(`${expr} <= $${params.length}`); }
  return parts.length ? `AND ${parts.join(' AND ')}` : '';
}

function mapSeries(raw: unknown): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of extractReturningRows<{ ym: string; amt: string | number }>(raw)) map.set(r.ym, toSafeInt(r.amt));
  return map;
}

/** Concern-split repository computing authoritative Rule 118 finance summary metrics. */
@Injectable()
export class ManagerFinancePaymentsAndSummarySummaryRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (q: (sql: string, p?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, p) => runner.query(sql, p));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback (Rule 71). */
  async findBusinessTimezone(gymId: string): Promise<string> {
    const rows = await this.withRunner((q) =>
      q(
        `SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL ORDER BY ts."updated_at" DESC LIMIT 1`,
        [gymId],
      ),
    );
    const tz = extractReturningRows<{ business_timezone?: string }>(rows)[0]?.business_timezone;
    return tz && isValidIanaTimezone(tz) ? tz : 'Asia/Kolkata';
  }

  /** Computes settled payments, refunds, approved expenses, method breakdown, 6-month series & overdue accounts. */
  async fetchSummaryData(gymId: string, branchId: string, timezone: string, dateFrom?: string, dateTo?: string): Promise<SummaryAggregateResult> {
    const todayDate = formatDateInTimezone(new Date(), timezone);
    const currentMonth = todayDate.slice(0, 7);
    const earliestMonth = shiftMonthPrefix(todayDate, -(MANAGER_FINANCE_LIMITS.MONTHLY_SERIES_WINDOW - 1));
    const settledPay = [...FINANCE_SETTLED_PAYMENT_STATUSES];
    const settledRef = [...FINANCE_SETTLED_REFUND_STATUSES];
    const payDateExpr = `to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM-DD')`;
    const refDateExpr = `to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM-DD')`;
    const payParams: unknown[] = [gymId, branchId, timezone, currentMonth, settledPay];
    const refParams: unknown[] = [gymId, branchId, timezone, currentMonth, settledRef];
    const methodParams: unknown[] = [gymId, branchId, settledPay];
    const payDateSql = appendDateBounds(payDateExpr, payParams, dateFrom, dateTo);
    const refDateSql = appendDateBounds(refDateExpr, refParams, dateFrom, dateTo);
    let methodDateSql = '';
    if (dateFrom || dateTo) {
      methodParams.push(timezone);
      const methodExpr = `to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $${methodParams.length}, 'YYYY-MM-DD')`;
      methodDateSql = appendDateBounds(methodExpr, methodParams, dateFrom, dateTo);
    }

    const [payRaw, refRaw, dueRaw, methodRaw, paySeriesRaw, refSeriesRaw, expSeriesRaw, defRaw] = await this.withRunner(async (q) => {
      const pRaw = await q(
        `SELECT COALESCE(SUM(p."amount_minor"), 0)::bigint AS "gross",
                COALESCE(SUM(p."amount_minor") FILTER (WHERE to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') = $4), 0)::bigint AS "month_gross",
                COALESCE(SUM(p."gst_amount_minor"), 0)::bigint AS "gst", COUNT(*)::int AS "cnt"
         FROM "payments" p
         WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL AND p."status"::text = ANY($5::text[]) ${payDateSql}`,
        payParams,
      );
      const rRaw = await q(
        `SELECT COALESCE(SUM(r."amount_minor"), 0)::bigint AS "total_ref",
                COALESCE(SUM(r."amount_minor") FILTER (WHERE to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') = $4), 0)::bigint AS "month_ref"
         FROM "payment_refunds" r
         WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL AND r."status"::text = ANY($5::text[]) ${refDateSql}`,
        refParams,
      );
      const dRaw = await q(
        `SELECT COALESCE(SUM(GREATEST(0, m."cached_due_minor")), 0)::bigint AS "pending_minor"
         FROM "members" m WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL`,
        [gymId, branchId],
      );
      const mRaw = await q(
        `SELECT p."method", COALESCE(SUM(p."amount_minor"), 0)::bigint AS "gross" FROM "payments" p
         WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL AND p."status"::text = ANY($3::text[]) ${methodDateSql}
         GROUP BY p."method"`,
        methodParams,
      );
      const psRaw = await q(
        `SELECT to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') AS "ym", COALESCE(SUM(p."amount_minor"), 0)::bigint AS "amt"
         FROM "payments" p
         WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL AND p."status"::text = ANY($4::text[])
           AND to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') >= $5 GROUP BY "ym"`,
        [gymId, branchId, timezone, settledPay, earliestMonth],
      );
      const rsRaw = await q(
        `SELECT to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') AS "ym", COALESCE(SUM(r."amount_minor"), 0)::bigint AS "amt"
         FROM "payment_refunds" r
         WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL AND r."status"::text = ANY($4::text[])
           AND to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') >= $5 GROUP BY "ym"`,
        [gymId, branchId, timezone, settledRef, earliestMonth],
      );
      const esRaw = await q(
        `SELECT to_char(e."expense_date", 'YYYY-MM') AS "ym", COALESCE(SUM(e."amount_minor"), 0)::bigint AS "amt"
         FROM "expenses" e
         WHERE e."gym_id" = $1::uuid AND e."branch_id" = $2::uuid AND e."deleted_at" IS NULL AND e."status" = 'APPROVED'
           AND to_char(e."expense_date", 'YYYY-MM') >= $3 GROUP BY "ym"`,
        [gymId, branchId, earliestMonth],
      );
      const dfRaw = await q(
        `SELECT ms."id", ms."member_id", m."full_name" AS "member_name", COALESCE(m."phone", '') AS "member_phone",
                COALESCE(mp."name", '') AS "plan_name", ms."due_minor", ms."end_date"
         FROM "member_subscriptions" ms
         INNER JOIN "members" m ON m."id" = ms."member_id" AND m."gym_id" = ms."gym_id" AND m."deleted_at" IS NULL
         LEFT JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = ms."gym_id" AND mp."deleted_at" IS NULL
         WHERE ms."gym_id" = $1::uuid AND ms."branch_id" = $2::uuid AND ms."deleted_at" IS NULL
           AND ms."due_minor" > 0 AND ms."status" IN ('ACTIVE', 'EXPIRED', 'PENDING')
         ORDER BY ms."end_date" ASC, ms."id" ASC LIMIT ${MANAGER_FINANCE_LIMITS.DEFAULTERS_MAX_ROWS}`,
        [gymId, branchId],
      );
      return [pRaw, rRaw, dRaw, mRaw, psRaw, rsRaw, esRaw, dfRaw] as const;
    });

    const pay = extractReturningRows<Record<string, unknown>>(payRaw)[0] ?? {};
    const ref = extractReturningRows<Record<string, unknown>>(refRaw)[0] ?? {};
    const due = extractReturningRows<Record<string, unknown>>(dueRaw)[0] ?? {};
    const revenueByMethod: Record<FinanceFePaymentMethod, number> = { UPI: 0, Cash: 0, Card: 0, NetBanking: 0, Cheque: 0, Other: 0 };
    for (const row of extractReturningRows<{ method: DbPaymentMethod; gross: string | number }>(methodRaw)) {
      revenueByMethod[mapDbMethodToFe(row.method)] += toSafeInt(row.gross);
    }
    const pMap = mapSeries(paySeriesRaw);
    const rMap = mapSeries(refSeriesRaw);
    const eMap = mapSeries(expSeriesRaw);
    const monthlyData = Array.from({ length: MANAGER_FINANCE_LIMITS.MONTHLY_SERIES_WINDOW }, (_, idx) => {
      const ym = shiftMonthPrefix(todayDate, idx - (MANAGER_FINANCE_LIMITS.MONTHLY_SERIES_WINDOW - 1));
      return { month: ym, revenue: (pMap.get(ym) ?? 0) - (rMap.get(ym) ?? 0), expenses: eMap.get(ym) ?? 0 };
    });

    return {
      totalGrossMinor: toSafeInt(pay.gross as string | number),
      monthlyGrossMinor: toSafeInt(pay.month_gross as string | number),
      gstCollectedMinor: toSafeInt(pay.gst as string | number),
      totalPayments: toSafeInt(pay.cnt as string | number),
      totalRefundsMinor: toSafeInt(ref.total_ref as string | number),
      monthlyRefundsMinor: toSafeInt(ref.month_ref as string | number),
      pendingAmountMinor: Math.max(0, toSafeInt(due.pending_minor as string | number)),
      revenueByMethod,
      monthlyData,
      defaulters: extractReturningRows<RawFinanceDefaulterRow>(defRaw),
      todayDate,
    };
  }
}
