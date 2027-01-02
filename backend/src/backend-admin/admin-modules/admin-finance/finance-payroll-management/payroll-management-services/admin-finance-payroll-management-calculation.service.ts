// RESPONSIBILITY: Computes authoritative minor-unit payroll breakdown from approved leaves, open salary advances, and completed PT sessions (Rules 71, 109, 119).
// FLOW: QueryController / Orchestrator -> CalculationService -> TENANT_DB parameterized reads + TX advance recovery.

import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { EntityManager } from 'typeorm';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface PayrollCalculationBreakdown {
  readonly staffId: string;
  readonly month: string;
  readonly currency: string;
  readonly daysInMonth: number;
  readonly baseSalaryMinor: number;
  readonly approvedLeaveDays: number;
  readonly dailyRateMinor: number;
  readonly leaveDeductionMinor: number;
  readonly openAdvanceIds: readonly string[];
  readonly openAdvances: ReadonlyArray<{ readonly id: string; readonly amountMinor: number }>;
  readonly advanceDeductionMinor: number;
  readonly completedPtSessions: number;
  readonly completedPtValueMinor: number;
  readonly ptCommissionRateBps: number;
  readonly ptCommissionMinor: number;
  readonly netPayableMinor: number;
}

function monthBounds(periodMonth: string): { start: string; end: string; daysInMonth: number } {
  const [y = 2026, m = 1] = periodMonth.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return { start: `${y}-${mm}-01`, end: `${y}-${mm}-${String(daysInMonth).padStart(2, '0')}`, daysInMonth };
}

/** Pure server-side payroll calculator using integer minor units (zero fake commission defaults). */
@Injectable()
export class AdminFinancePayrollManagementCalculationService {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Computes itemized payroll breakdown for `(gymId, staffId, periodMonth)`. */
  async calculateBreakdown(
    gymId: string,
    staffId: string,
    periodMonth: string,
    ptCommissionRateBps: number = 0,
    manager?: EntityManager,
  ): Promise<PayrollCalculationBreakdown> {
    if (!UUID_RE.test(staffId)) {
      throw new BadRequestException({ message: 'Invalid staffId.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: 'PAYROLL.CALC.INVALID_STAFF_ID', statusCode: HttpStatus.BAD_REQUEST });
    }
    if (!MONTH_RE.test(periodMonth)) {
      throw new BadRequestException({ message: 'Month must use YYYY-MM format.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: 'PAYROLL.CALC.INVALID_MONTH', statusCode: HttpStatus.BAD_REQUEST });
    }
    const bps = Math.max(0, Math.min(10000, Math.trunc(Number(ptCommissionRateBps || 0))));
    const exec = async <T>(sql: string, params: unknown[]): Promise<T[]> => {
      if (manager) return extractReturningRows<T>(await manager.query(sql, params));
      const ds = await this.tenantDbManager.getCurrentTenantDataSource();
      return extractReturningRows<T>(await ds.query(sql, params));
    };

    const staff = (await exec<{ id: string; salary_minor: number; currency: string; salary_type: string }>(
      `SELECT "id", "salary_minor", "currency", "salary_type" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, staffId],
    ))[0];
    if (!staff) {
      throw new NotFoundException({ message: 'Staff member not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: 'PAYROLL.STAFF.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND });
    }

    const { start, end, daysInMonth } = monthBounds(periodMonth);
    const baseSalaryMinor = Math.max(0, Math.trunc(Number(staff.salary_minor ?? 0)));
    const currency = staff.currency || 'INR';
    const dailyRateMinor = staff.salary_type === 'DAILY' ? baseSalaryMinor : Math.round(baseSalaryMinor / daysInMonth);

    const leaveRow = (await exec<{ leave_days: number }>(
      `SELECT COALESCE(SUM(
         GREATEST(0, (LEAST("end_date", $4::date) - GREATEST("start_date", $3::date)) + 1)
       ), 0)::int AS "leave_days"
       FROM "trainer_leave_requests"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid
         AND "status"::text = 'APPROVED' AND "deleted_at" IS NULL
         AND "start_date" <= $4::date AND "end_date" >= $3::date`,
      [gymId, staffId, start, end],
    ))[0];
    const approvedLeaveDays = Math.min(daysInMonth, Math.max(0, Math.trunc(Number(leaveRow?.leave_days ?? 0))));
    const leaveDeductionMinor = Math.min(baseSalaryMinor, approvedLeaveDays * dailyRateMinor);

    const advances = await exec<{ id: string; amount_minor: number }>(
      `SELECT "id", "amount_minor" FROM "salary_advances"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid
         AND "currency" = $3 AND "status"::text = 'DISBURSED' AND "deleted_at" IS NULL
       ORDER BY "created_at" ASC${manager ? ' FOR UPDATE' : ''}`,
      [gymId, staffId, currency],
    );
    const openAdvances = advances.map((a) => ({
      id: a.id,
      amountMinor: Math.max(0, Math.trunc(Number(a.amount_minor ?? 0))),
    }));
    const openAdvanceIds = openAdvances.map((a) => a.id);
    const availableBeforeAdvances = Math.max(0, baseSalaryMinor - leaveDeductionMinor);
    // Select only advances fully covered (FIFO) so ledger recovery always matches RECOVERED rows 1:1.
    let advanceDeductionMinor = 0;
    for (const adv of openAdvances) {
      if (advanceDeductionMinor + adv.amountMinor <= availableBeforeAdvances) {
        advanceDeductionMinor += adv.amountMinor;
      }
    }

    // Count strictly COMPLETED coaching sessions occurring inside the target payroll month
    // (avoids double-paying cumulative pt_assignments.completed_sessions across months).
    const ptRows = await exec<{ session_count: number; price_minor: number; total_sessions: number }>(
      `SELECT COUNT(*)::int AS "session_count",
              MAX(pa."price_minor")::bigint AS "price_minor",
              MAX(pa."total_sessions")::int AS "total_sessions"
       FROM "coaching_sessions" cs
       INNER JOIN LATERAL (
         SELECT p."price_minor", p."total_sessions"
         FROM "pt_assignments" p
         WHERE p."gym_id" = cs."gym_id"
           AND p."trainer_staff_id" = cs."trainer_staff_id"
           AND p."member_id" = cs."member_id"
           AND p."currency" = $3
           AND p."deleted_at" IS NULL
           AND p."status"::text IN ('ACTIVE', 'COMPLETED')
           AND p."total_sessions" > 0
         ORDER BY p."created_at" DESC
         LIMIT 1
       ) pa ON true
       WHERE cs."gym_id" = $1::uuid
         AND cs."trainer_staff_id" = $2::uuid
         AND cs."status"::text = 'COMPLETED'
         AND cs."deleted_at" IS NULL
         AND cs."scheduled_at" >= $4::date
         AND cs."scheduled_at" < ($5::date + INTERVAL '1 day')
       GROUP BY cs."member_id"`,
      [gymId, staffId, currency, start, end],
    );
    let completedPtSessions = 0;
    let completedPtValueMinor = 0;
    for (const row of ptRows) {
      const done = Math.max(0, Math.trunc(Number(row.session_count ?? 0)));
      const total = Math.max(0, Math.trunc(Number(row.total_sessions ?? 0)));
      const price = Math.max(0, Math.trunc(Number(row.price_minor ?? 0)));
      completedPtSessions += done;
      if (done > 0 && total > 0 && price > 0) {
        completedPtValueMinor += Math.round((price * done) / total);
      }
    }
    const ptCommissionMinor = bps > 0 ? Math.round((completedPtValueMinor * bps) / 10000) : 0;
    const netPayableMinor = Math.max(0, baseSalaryMinor - leaveDeductionMinor - advanceDeductionMinor + ptCommissionMinor);

    return {
      staffId,
      month: periodMonth,
      currency,
      daysInMonth,
      baseSalaryMinor,
      approvedLeaveDays,
      dailyRateMinor,
      leaveDeductionMinor,
      openAdvanceIds,
      openAdvances,
      advanceDeductionMinor,
      completedPtSessions,
      completedPtValueMinor,
      ptCommissionRateBps: bps,
      ptCommissionMinor,
      netPayableMinor,
    };
  }

  /** Marks included disbursed advances as RECOVERED inside active TX. */
  async markAdvancesRecovered(manager: EntityManager, gymId: string, advanceIds: readonly string[]): Promise<number> {
    if (advanceIds.length === 0) return 0;
    const raw: unknown = await manager.query(
      `UPDATE "salary_advances"
       SET "status" = 'RECOVERED'::"salary_advances_status_enum", "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = ANY($2::uuid[])
         AND "status"::text = 'DISBURSED' AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, [...advanceIds]],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Restores previously recovered advances back to DISBURSED on full payroll reversal inside active TX. */
  async restoreAdvancesDisbursed(manager: EntityManager, gymId: string, advanceIds: readonly string[]): Promise<number> {
    if (advanceIds.length === 0) return 0;
    const raw: unknown = await manager.query(
      `UPDATE "salary_advances"
       SET "status" = 'DISBURSED'::"salary_advances_status_enum", "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = ANY($2::uuid[])
         AND "status"::text = 'RECOVERED' AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, [...advanceIds]],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Builds a concise, auditable breakdown note persisted on the payroll row. */
  formatBreakdownNote(b: PayrollCalculationBreakdown): string {
    return `Auto-calc: base=${b.baseSalaryMinor} leave(${b.approvedLeaveDays}d)=-${b.leaveDeductionMinor} adv(${b.openAdvanceIds.length})=-${b.advanceDeductionMinor} pt(${b.completedPtSessions}s@${b.ptCommissionRateBps}bps)=+${b.ptCommissionMinor} net=${b.netPayableMinor} ${b.currency}`;
  }
}
