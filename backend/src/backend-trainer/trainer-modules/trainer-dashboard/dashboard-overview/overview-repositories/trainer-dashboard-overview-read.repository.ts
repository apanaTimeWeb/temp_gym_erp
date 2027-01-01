// RESPONSIBILITY: Scoped read-only SQL slices for trainer dashboard overview (Rules 0G, 21, 39A, 53, 92).
// FLOW: QueryService -> ReadRepository (Promise.all slices) -> TENANT_DB parameterized SQL (zero medical ciphertext reads).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawDashboardPlanCountRow,
  RawDashboardProgressRow,
  RawDashboardRecentMemberRow,
  RawDashboardSessionCountsRow,
  RawDashboardShiftRow,
  RawDashboardStaffRow,
  RawDashboardUpcomingRow,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-types/trainer-dashboard-overview.types';

/** Read-only repository enforcing gym_id, branch_id, trainer_staff_id, and deleted_at IS NULL on every slice. */
@Injectable()
export class TrainerDashboardReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawDashboardStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT s."id", s."primary_branch_id", s."full_name", b."timezone" AS "branch_timezone"
       FROM "staff" s
       LEFT JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = s."gym_id" AND b."deleted_at" IS NULL
       WHERE s."gym_id" = $1::uuid AND s."user_id" = $2::uuid AND s."status" = 'ACTIVE' AND s."deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawDashboardStaffRow[];
    return rows[0] ?? null;
  }

  async findShiftForDay(gymId: string, staffId: string, dayOfWeek: number): Promise<RawDashboardShiftRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "start_time", "end_time", "is_available" FROM "trainer_availability"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "day_of_week" = $3::int AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, staffId, dayOfWeek],
    )) as RawDashboardShiftRow[];
    return rows[0] ?? null;
  }

  async findSessionCounts(gymId: string, branchId: string | null, staffId: string, today: string, startDate: string, endDate: string): Promise<RawDashboardSessionCountsRow | undefined> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId, today, startDate, endDate];
    const branchClause = branchId ? `AND "branch_id" = $6::uuid` : '';
    if (branchId) params.push(branchId);
    const rows = (await ds.manager.query(
      `SELECT COUNT(*) FILTER (WHERE "scheduled_at"::date = $3::date AND "status" <> 'CANCELLED'::coach_sess_status_enum)::int AS "todays_sessions",
              COUNT(*) FILTER (WHERE "scheduled_at"::date BETWEEN $4::date AND $5::date AND "status" = 'COMPLETED'::coach_sess_status_enum)::int AS "completed_sessions",
              COUNT(*) FILTER (WHERE "scheduled_at"::date BETWEEN $4::date AND $5::date AND "status" = 'SCHEDULED'::coach_sess_status_enum)::int AS "pending_sessions"
       FROM "coaching_sessions" WHERE "gym_id" = $1::uuid AND "trainer_staff_id" = $2::uuid AND "deleted_at" IS NULL ${branchClause}`,
      params,
    )) as RawDashboardSessionCountsRow[];
    return rows[0];
  }

  async countAssignedMembersAndPendingPlans(gymId: string, branchId: string | null, staffId: string, today: string): Promise<{ myMembersCount: number; pendingWorkoutPlans: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId, today];
    const branchClause = branchId ? `AND pa."branch_id" = $4::uuid` : '';
    if (branchId) params.push(branchId);
    const rows = (await ds.manager.query(
      `SELECT COUNT(DISTINCT pa."member_id")::int AS "my_members_count",
              COUNT(DISTINCT pa."member_id") FILTER (
                WHERE NOT EXISTS (
                  SELECT 1 FROM "assigned_workout_plans" awp
                  WHERE awp."gym_id" = pa."gym_id" AND awp."member_id" = pa."member_id"
                    AND awp."deleted_at" IS NULL AND (awp."end_date" IS NULL OR awp."end_date" >= $3::date)
                )
              )::int AS "pending_workout_plans"
       FROM "pt_assignments" pa
       WHERE pa."gym_id" = $1::uuid AND pa."trainer_staff_id" = $2::uuid
         AND pa."status" = 'ACTIVE'::pt_assignments_status_enum AND pa."deleted_at" IS NULL ${branchClause}`,
      params,
    )) as Array<{ my_members_count: number; pending_workout_plans: number }>;
    return { myMembersCount: Number(rows[0]?.my_members_count ?? 0), pendingWorkoutPlans: Number(rows[0]?.pending_workout_plans ?? 0) };
  }

  async countTodaysMemberAttendance(gymId: string, branchId: string | null, staffId: string, today: string): Promise<number> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId, today];
    const branchClause = branchId ? `AND ar."branch_id" = $4::uuid` : '';
    if (branchId) params.push(branchId);
    const rows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "attendance_records" ar
       WHERE ar."gym_id" = $1::uuid AND ar."subject_type" = 'MEMBER'::attend_subject_type_enum
         AND ar."attendance_date" = $3::date AND ar."deleted_at" IS NULL ${branchClause}
         AND (ar."trainer_id" = $2::uuid OR EXISTS (SELECT 1 FROM "pt_assignments" pa WHERE pa."gym_id" = ar."gym_id" AND pa."member_id" = ar."subject_id" AND pa."trainer_staff_id" = $2::uuid AND pa."deleted_at" IS NULL))`,
      params,
    )) as Array<{ total: number }>;
    return Number(rows[0]?.total ?? 0);
  }

  async findUpcomingSessions(gymId: string, branchId: string | null, staffId: string): Promise<RawDashboardUpcomingRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId];
    const branchClause = branchId ? `AND cs."branch_id" = $3::uuid` : '';
    if (branchId) params.push(branchId);
    return (await ds.manager.query(
      `SELECT cs."id", m."full_name" AS "member_name", cs."scheduled_at"
       FROM "coaching_sessions" cs
       INNER JOIN "members" m ON m."id" = cs."member_id" AND m."gym_id" = cs."gym_id" AND m."deleted_at" IS NULL
       WHERE cs."gym_id" = $1::uuid AND cs."trainer_staff_id" = $2::uuid AND cs."status" = 'SCHEDULED'::coach_sess_status_enum
         AND cs."scheduled_at" >= now() AND cs."deleted_at" IS NULL ${branchClause}
       ORDER BY cs."scheduled_at" ASC LIMIT 5`,
      params,
    )) as RawDashboardUpcomingRow[];
  }

  async findRecentProgress(gymId: string, branchId: string | null, staffId: string): Promise<RawDashboardProgressRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId];
    const branchClause = branchId ? `AND mpl."branch_id" = $3::uuid` : '';
    if (branchId) params.push(branchId);
    return (await ds.manager.query(
      `SELECT mpl."id", m."full_name" AS "member_name", mpl."recorded_date", mpl."weight_grams"
       FROM "member_progress_logs" mpl
       INNER JOIN "members" m ON m."id" = mpl."member_id" AND m."gym_id" = mpl."gym_id" AND m."deleted_at" IS NULL
       WHERE mpl."gym_id" = $1::uuid AND mpl."trainer_staff_id" = $2::uuid AND mpl."deleted_at" IS NULL ${branchClause}
       ORDER BY mpl."recorded_date" DESC, mpl."created_at" DESC LIMIT 5`,
      params,
    )) as RawDashboardProgressRow[];
  }

  async findMembersByPlan(gymId: string, branchId: string | null, staffId: string): Promise<RawDashboardPlanCountRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId];
    const branchClause = branchId ? `AND pa."branch_id" = $3::uuid` : '';
    if (branchId) params.push(branchId);
    return (await ds.manager.query(
      `SELECT COALESCE(mp."name", 'Unassigned') AS "plan_name", COUNT(DISTINCT pa."member_id")::int AS "member_count"
       FROM "pt_assignments" pa
       LEFT JOIN "member_subscriptions" ms ON ms."gym_id" = pa."gym_id" AND ms."member_id" = pa."member_id" AND ms."status" = 'ACTIVE'::member_subs_status_enum AND ms."deleted_at" IS NULL
       LEFT JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = pa."gym_id" AND mp."deleted_at" IS NULL
       WHERE pa."gym_id" = $1::uuid AND pa."trainer_staff_id" = $2::uuid AND pa."status" = 'ACTIVE'::pt_assignments_status_enum AND pa."deleted_at" IS NULL ${branchClause}
       GROUP BY COALESCE(mp."name", 'Unassigned') ORDER BY "member_count" DESC`,
      params,
    )) as RawDashboardPlanCountRow[];
  }

  async findRecentMembers(gymId: string, branchId: string | null, staffId: string): Promise<RawDashboardRecentMemberRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, staffId];
    const branchClause = branchId ? `AND pa."branch_id" = $3::uuid` : '';
    if (branchId) params.push(branchId);
    return (await ds.manager.query(
      `SELECT m."id", m."full_name", mp."name" AS "plan_name", m."status"::text AS "status", m."joined_date"
       FROM "pt_assignments" pa
       INNER JOIN "members" m ON m."id" = pa."member_id" AND m."gym_id" = pa."gym_id" AND m."deleted_at" IS NULL
       LEFT JOIN "member_subscriptions" ms ON ms."gym_id" = pa."gym_id" AND ms."member_id" = pa."member_id" AND ms."status" = 'ACTIVE'::member_subs_status_enum AND ms."deleted_at" IS NULL
       LEFT JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = pa."gym_id" AND mp."deleted_at" IS NULL
       WHERE pa."gym_id" = $1::uuid AND pa."trainer_staff_id" = $2::uuid AND pa."deleted_at" IS NULL ${branchClause}
       ORDER BY pa."created_at" DESC LIMIT 5`,
      params,
    )) as RawDashboardRecentMemberRow[];
  }
}
