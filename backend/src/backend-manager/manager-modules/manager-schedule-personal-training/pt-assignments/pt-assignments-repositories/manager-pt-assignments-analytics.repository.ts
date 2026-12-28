// RESPONSIBILITY: Concern-split analytics read repository for PT KPIs & trainer workload (Rules 7, 39A, 75, 89).
// FLOW: QueryService -> AnalyticsRepo -> TenantDataSourceManagerService -> TENANT_DB (read-only joins).

import { Injectable } from '@nestjs/common';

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

/** Read-only analytics repository for branch PT dashboard KPIs and trainer workload aggregation. */
@Injectable()
export class ManagerPtAssignmentsAnalyticsRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Computes authoritative branch PT KPIs from pt_assignments and coaching_sessions. */
  async fetchDashboardKpis(gymId: string, branchId: string): Promise<PtDashboardKpisWire> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const [assignRows, sessRows]: [
      Array<{ active_count: string; expiring_count: string; monthly_rev_minor: string }>,
      Array<{ today_count: string }>,
    ] = await Promise.all([
      ds.query(
        `SELECT
           COUNT(*) FILTER (WHERE "status" = 'ACTIVE'::pt_assignments_status_enum)::text AS "active_count",
           COUNT(*) FILTER (
             WHERE "status" = 'ACTIVE'::pt_assignments_status_enum
               AND "end_date" IS NOT NULL
               AND "end_date" >= (now() AT TIME ZONE 'UTC')::date
               AND "end_date" <= ((now() AT TIME ZONE 'UTC')::date + $3::integer)
           )::text AS "expiring_count",
           COALESCE(
             SUM("amount_paid_minor") FILTER (
               WHERE date_trunc('month', "created_at" AT TIME ZONE 'UTC') = date_trunc('month', now() AT TIME ZONE 'UTC')
                 AND "status" <> 'CANCELLED'::pt_assignments_status_enum
             ), 0
           )::text AS "monthly_rev_minor"
         FROM "pt_assignments"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
        [gymId, branchId, PT_ASSIGNMENT_LIMITS.EXPIRING_SOON_DAYS],
      ),
      ds.query(
        `SELECT COUNT(*)::text AS "today_count"
         FROM "coaching_sessions"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid
           AND "deleted_at" IS NULL
           AND ("scheduled_at" AT TIME ZONE 'UTC')::date = (now() AT TIME ZONE 'UTC')::date`,
        [gymId, branchId],
      ),
    ]);
    const a = assignRows[0];
    return {
      totalActiveAssignments: Number(a?.active_count ?? 0),
      sessionsScheduledToday: Number(sessRows[0]?.today_count ?? 0),
      packagesExpiringSoon: Number(a?.expiring_count ?? 0),
      monthlyPtRevenue: Number(a?.monthly_rev_minor ?? 0),
      currency: PT_DEFAULT_CURRENCY,
    };
  }

  /** Computes trainer workload joining branch_staff, staff, pt_assignments, coaching_sessions & staff_ratings. */
  async fetchTrainerWorkload(gymId: string, branchId: string): Promise<PtTrainerWorkloadWire[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows: Array<{
      trainer_id: string;
      trainer_name: string;
      active_clients: string;
      sessions_conducted: string;
      avg_rating: string | null;
    }> = await ds.query(
      `SELECT
         s."id" AS "trainer_id",
         s."full_name" AS "trainer_name",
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
        trainerId: row.trainer_id,
        trainerName: row.trainer_name,
        activeClients,
        totalSessionsConducted: Number(row.sessions_conducted),
        rating: Math.min(5, Math.max(0, Number(row.avg_rating ?? 0))),
        status: resolveTrainerAvailability(activeClients),
      };
    });
  }
}
