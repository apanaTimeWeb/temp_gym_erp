// RESPONSIBILITY: Concern-split analytics read repository for PT KPIs & trainer workload (Rules 7, 39A, 63, 71, 75, 89).
// FLOW: QueryService -> AnalyticsRepo -> single bounded QueryRunner -> TENANT_DB (tenant IANA timezone).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  PT_ASSIGNMENT_LIMITS,
  PT_DEFAULT_CURRENCY,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';
import { resolveTrainerAvailability } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-domain/manager-pt-assignments.domain';

import type {
  PtDashboardKpisWire,
  PtTrainerWorkloadWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';
import type { QueryRunner } from 'typeorm';

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/** Read-only analytics repository for branch PT dashboard KPIs and trainer workload aggregation. */
@Injectable()
export class ManagerPtAssignmentsAnalyticsRepository {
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

  /** Computes authoritative branch PT KPIs anchored to tenant IANA business_timezone (Rule 71). */
  async fetchDashboardKpis(gymId: string, branchId: string): Promise<PtDashboardKpisWire> {
    return this.withRunner(async (runner) => {
      const tzRows: Array<{ business_timezone?: string }> = await runner.query(
        `SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL LIMIT 1`,
        [gymId],
      );
      const rawTz = tzRows[0]?.business_timezone;
      const tz = rawTz && isValidIanaTimezone(rawTz) ? rawTz : DEFAULT_TIMEZONE;

      const currencyRows: Array<{ currency: string; revenue_minor: string; transaction_count: number }> = await runner.query(
        `SELECT "currency",
                COALESCE(SUM("amount_paid_minor"), 0)::text AS "revenue_minor",
                COUNT(*)::int AS "transaction_count"
         FROM "pt_assignments"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
           AND date_trunc('month', "created_at" AT TIME ZONE $3) = date_trunc('month', now() AT TIME ZONE $3)
           AND "status" <> 'CANCELLED'::pt_assignments_status_enum
         GROUP BY "currency"
         ORDER BY SUM("amount_paid_minor") DESC, "currency" ASC`,
        [gymId, branchId, tz],
      );
      const activeCurrency = currencyRows[0]?.currency?.trim() || PT_DEFAULT_CURRENCY;
      const assignRows: Array<{ active_count: string; expiring_count: string; monthly_rev_minor: string }> = await runner.query(
        `SELECT
           COUNT(*) FILTER (WHERE "status" = 'ACTIVE'::pt_assignments_status_enum)::text AS "active_count",
           COUNT(*) FILTER (
             WHERE "status" = 'ACTIVE'::pt_assignments_status_enum
               AND "end_date" IS NOT NULL
               AND "end_date" >= (now() AT TIME ZONE $4)::date
               AND "end_date" <= ((now() AT TIME ZONE $4)::date + $3::integer)
           )::text AS "expiring_count",
           COALESCE(
             SUM("amount_paid_minor") FILTER (
               WHERE "currency" = $5
                 AND date_trunc('month', "created_at" AT TIME ZONE $4) = date_trunc('month', now() AT TIME ZONE $4)
                 AND "status" <> 'CANCELLED'::pt_assignments_status_enum
             ), 0
           )::text AS "monthly_rev_minor"
         FROM "pt_assignments"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
        [gymId, branchId, PT_ASSIGNMENT_LIMITS.EXPIRING_SOON_DAYS, tz, activeCurrency],
      );
      const sessRows: Array<{ today_count: string }> = await runner.query(
        `SELECT COUNT(*)::text AS "today_count"
         FROM "coaching_sessions"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid
           AND "deleted_at" IS NULL
           AND ("scheduled_at" AT TIME ZONE $3)::date = (now() AT TIME ZONE $3)::date`,
        [gymId, branchId, tz],
      );
      const a = assignRows[0];
      return {
        totalActiveAssignments: Number(a?.active_count ?? 0),
        sessionsScheduledToday: Number(sessRows[0]?.today_count ?? 0),
        packagesExpiringSoon: Number(a?.expiring_count ?? 0),
        monthlyPtRevenue: Number(a?.monthly_rev_minor ?? 0),
        currency: activeCurrency,
        hasMixedCurrencies: currencyRows.length > 1,
        currencyTotals: currencyRows.map((c) => ({
          currency: String(c.currency),
          revenueMinor: String(c.revenue_minor ?? '0'),
          transactionCount: Number(c.transaction_count ?? 0),
        })),
      };
    });
  }

  /** Computes trainer workload joining branch_staff, staff, pt_assignments, coaching_sessions & staff_ratings. */
  async fetchTrainerWorkload(gymId: string, branchId: string): Promise<PtTrainerWorkloadWire[]> {
    return this.withRunner(async (runner) => {
      const rows: Array<{
        trainer_id: string; trainer_name: string; active_clients: string; sessions_conducted: string; avg_rating: string | null;
      }> = await runner.query(
        `SELECT
           s."id" AS "trainer_id", s."full_name" AS "trainer_name",
           COALESCE(pa."active_clients", 0)::text AS "active_clients",
           COALESCE(cs."sessions_conducted", 0)::text AS "sessions_conducted",
           ROUND(COALESCE(sr."avg_rating", 0)::numeric, 1)::text AS "avg_rating"
         FROM "branch_staff" bs
         INNER JOIN "staff" s ON s."id" = bs."staff_id" AND s."gym_id" = bs."gym_id" AND s."deleted_at" IS NULL
         LEFT JOIN (
           SELECT "trainer_staff_id", COUNT(*)::integer AS "active_clients"
           FROM "pt_assignments"
           WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "status" = 'ACTIVE'::pt_assignments_status_enum AND "deleted_at" IS NULL
           GROUP BY "trainer_staff_id"
         ) pa ON pa."trainer_staff_id" = s."id"
         LEFT JOIN (
           SELECT "trainer_staff_id", COUNT(*)::integer AS "sessions_conducted"
           FROM "coaching_sessions"
           WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "status" = 'COMPLETED'::coach_sess_status_enum AND "deleted_at" IS NULL
           GROUP BY "trainer_staff_id"
         ) cs ON cs."trainer_staff_id" = s."id"
         LEFT JOIN (
           SELECT "staff_id", AVG("rating_score") AS "avg_rating"
           FROM "staff_ratings"
           WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
           GROUP BY "staff_id"
         ) sr ON sr."staff_id" = s."id"
         WHERE bs."gym_id" = $1::uuid AND bs."branch_id" = $2::uuid AND bs."deleted_at" IS NULL
           AND s."status" = 'ACTIVE'::staff_status_enum
         ORDER BY s."full_name" ASC`,
        [gymId, branchId],
      );
      return rows.map((row) => {
        const activeClients = Number(row.active_clients);
        return {
          trainerId: row.trainer_id, trainerName: row.trainer_name, activeClients,
          totalSessionsConducted: Number(row.sessions_conducted),
          rating: Math.min(5, Math.max(0, Number(row.avg_rating ?? 0))),
          status: resolveTrainerAvailability(activeClients),
        };
      });
    });
  }
}
