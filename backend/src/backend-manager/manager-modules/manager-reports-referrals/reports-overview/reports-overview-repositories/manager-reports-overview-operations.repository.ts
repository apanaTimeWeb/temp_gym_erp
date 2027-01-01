// RESPONSIBILITY: Read-only operational SQL aggregates (members, churn, attendance, trainer performance) (Rules 7, 21, 71).
// FLOW: QueryService -> OperationsRepository -> TENANT_DB (branches, members, attendance_records, staff, pt_assignments, staff_ratings).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { MANAGER_REPORTS_LIMITS } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-constants/manager-reports-overview.constants';
import {
  computePercent,
  shiftMonthPrefix,
  toNonNegInt,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-domain/manager-reports-overview.domain';

import type { ReportsOperationsSnapshot } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-types/manager-reports-overview.types';
import type { QueryRunner } from 'typeorm';

function toSafeDateOnly(val: string | Date): string {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? '' : val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

/** Concern-split repository computing branch members, attendance, churn, and trainer performance metrics. */
@Injectable()
export class ManagerReportsOverviewOperationsRepository {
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

  /** Computes operational report series strictly within caller gym_id + branch_id scope. */
  async fetchOperations(
    gymId: string,
    branchId: string,
    from: string,
    to: string,
    todayDate: string,
  ): Promise<ReportsOperationsSnapshot> {
    const currentMonth = todayDate.slice(0, 7);
    const earliestMonth = shiftMonthPrefix(todayDate, -(MANAGER_REPORTS_LIMITS.MONTHLY_SERIES_WINDOW - 1));

    const [branchRaw, memRaw, attRaw, newSeriesRaw, churnSeriesRaw, trainerRaw] = await this.withRunner(
      async (runner) => {
        const branchRes: unknown = await runner.query(
          `SELECT "name" FROM "branches" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
          [branchId, gymId],
        );
        const memRes: unknown = await runner.query(
          `SELECT COUNT(*)::int AS "total",
                  COUNT(*) FILTER (WHERE "status" = 'ACTIVE')::int AS "active",
                  COUNT(*) FILTER (WHERE "status" = 'EXPIRED')::int AS "expired",
                  COUNT(*) FILTER (WHERE to_char(COALESCE("joined_date", "created_at"::date), 'YYYY-MM') = $3)::int AS "new_this_month"
           FROM "members" WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
          [gymId, branchId, currentMonth],
        );
        const attRes: unknown = await runner.query(
          `SELECT a."attendance_date",
                  COUNT(*) FILTER (WHERE a."status" IN ('PRESENT', 'LATE'))::int AS "present",
                  COUNT(*) FILTER (WHERE a."status" = 'ABSENT')::int AS "absent"
           FROM "attendance_records" a
           WHERE a."gym_id" = $1::uuid AND a."branch_id" = $2::uuid AND a."subject_type" = 'MEMBER'
             AND a."deleted_at" IS NULL AND a."attendance_date" BETWEEN $3::date AND $4::date
           GROUP BY a."attendance_date" ORDER BY a."attendance_date" DESC
           LIMIT ${MANAGER_REPORTS_LIMITS.ATTENDANCE_DAYS_WINDOW}`,
          [gymId, branchId, from, to],
        );
        const newSeriesRes: unknown = await runner.query(
          `SELECT to_char(COALESCE("joined_date", "created_at"::date), 'YYYY-MM') AS "ym", COUNT(*)::int AS "cnt"
           FROM "members" WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
             AND to_char(COALESCE("joined_date", "created_at"::date), 'YYYY-MM') >= $3
           GROUP BY "ym"`,
          [gymId, branchId, earliestMonth],
        );
        const churnSeriesRes: unknown = await runner.query(
          `SELECT to_char("updated_at"::date, 'YYYY-MM') AS "ym", COUNT(*)::int AS "cnt"
           FROM "members" WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
             AND "status" IN ('EXPIRED', 'INACTIVE') AND to_char("updated_at"::date, 'YYYY-MM') >= $3
           GROUP BY "ym"`,
          [gymId, branchId, earliestMonth],
        );
        const trainerRes: unknown = await runner.query(
          `SELECT s."id", s."full_name" AS "trainer_name", s."role_code" AS "specialization",
                  COALESCE(pt."active_clients", 0)::int AS "active_clients",
                  COALESCE(pt."completed_sessions", 0)::int AS "completed_sessions",
                  COALESCE(pt."total_sessions", 0)::int AS "total_sessions",
                  COALESCE(pt."revenue_minor", 0)::bigint AS "revenue_minor",
                  COALESCE(rt."avg_rating", 0)::float8 AS "avg_rating"
           FROM "staff" s
           LEFT JOIN (
             SELECT "trainer_staff_id",
                    COUNT(*) FILTER (WHERE "status" = 'ACTIVE')::int AS "active_clients",
                    SUM("completed_sessions")::int AS "completed_sessions",
                    SUM("total_sessions")::int AS "total_sessions",
                    SUM("amount_paid_minor")::bigint AS "revenue_minor"
             FROM "pt_assignments"
             WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
             GROUP BY "trainer_staff_id"
           ) pt ON pt."trainer_staff_id" = s."id"
           LEFT JOIN (
             SELECT "staff_id", AVG("rating_score")::float8 AS "avg_rating"
             FROM "staff_ratings"
             WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
             GROUP BY "staff_id"
           ) rt ON rt."staff_id" = s."id"
           WHERE s."gym_id" = $1::uuid AND s."primary_branch_id" = $2::uuid AND s."status" = 'ACTIVE' AND s."deleted_at" IS NULL
           ORDER BY "active_clients" DESC, s."full_name" ASC LIMIT ${MANAGER_REPORTS_LIMITS.TRAINERS_LIMIT}`,
          [gymId, branchId],
        );
        return [branchRes, memRes, attRes, newSeriesRes, churnSeriesRes, trainerRes] as const;
      },
    );

    const branchName = extractReturningRows<{ name: string }>(branchRaw)[0]?.name ?? 'Current Branch';
    const mem = extractReturningRows<{ total: number; active: number; expired: number; new_this_month: number }>(memRaw)[0];
    const totalMembers = toNonNegInt(mem?.total);
    const activeMembers = toNonNegInt(mem?.active);
    const expiredMembers = toNonNegInt(mem?.expired);
    const newMembersThisMonth = toNonNegInt(mem?.new_this_month);

    const attendanceData = extractReturningRows<{ attendance_date: string | Date; present: number; absent: number }>(attRaw)
      .reverse()
      .map((r) => {
        const present = toNonNegInt(r.present);
        const absent = toNonNegInt(r.absent);
        const date = toSafeDateOnly(r.attendance_date);
        return { date, present, absent, rate: computePercent(present, present + absent) };
      });
    const avgAttendanceRate = attendanceData.length > 0
      ? Math.round((attendanceData.reduce((s, d) => s + d.rate, 0) / attendanceData.length) * 10) / 10
      : 0;

    const toCountMap = (raw: unknown): Map<string, number> => {
      const m = new Map<string, number>();
      for (const r of extractReturningRows<{ ym: string; cnt: number }>(raw)) m.set(r.ym, toNonNegInt(r.cnt));
      return m;
    };
    const newMap = toCountMap(newSeriesRaw);
    const chMap = toCountMap(churnSeriesRaw);
    const memberChurnData = Array.from({ length: MANAGER_REPORTS_LIMITS.MONTHLY_SERIES_WINDOW }, (_, idx) => {
      const month = shiftMonthPrefix(todayDate, idx - (MANAGER_REPORTS_LIMITS.MONTHLY_SERIES_WINDOW - 1));
      return { month, newMembers: newMap.get(month) ?? 0, churned: chMap.get(month) ?? 0, active: activeMembers };
    });

    const trainerPerformance = extractReturningRows<{
      id: string; trainer_name: string; specialization: string; active_clients: number;
      completed_sessions: number; total_sessions: number; revenue_minor: string | number; avg_rating: number;
    }>(trainerRaw).map((t) => {
      const completed = toNonNegInt(t.completed_sessions);
      const total = toNonNegInt(t.total_sessions);
      const completionRate = computePercent(completed, total);
      return {
        id: t.id,
        trainerName: t.trainer_name,
        specialization: t.specialization,
        activeClients: toNonNegInt(t.active_clients),
        sessionsCompleted: completed,
        completionRate,
        avgRating: Math.min(5, Math.max(0, Math.round(Number(t.avg_rating ?? 0) * 10) / 10)),
        revenueGenerated: toNonNegInt(t.revenue_minor),
        retentionRate: 0,
      };
    });

    const assignedTrainers = trainerPerformance.filter((t) => t.activeClients > 0).length;
    return {
      branchName,
      totalMembers,
      activeMembers,
      newMembersThisMonth,
      churnRate: computePercent(expiredMembers, totalMembers),
      avgAttendanceRate,
      attendanceData,
      memberChurnData,
      trainerPerformance,
      trainerUtilization: computePercent(assignedTrainers, trainerPerformance.length),
    };
  }
}
