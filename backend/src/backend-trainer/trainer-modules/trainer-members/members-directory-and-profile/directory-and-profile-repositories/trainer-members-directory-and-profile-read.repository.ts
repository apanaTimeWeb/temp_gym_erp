// RESPONSIBILITY: Scoped read-only SQL queries for trainer staff resolution, assigned member directory, stats, broadcast summary, and detail (Rules 0G, 7, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB (members, staff, pt_assignments, subscriptions, plans, branches, blacklist).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawTrainerMemberRow,
  RawTrainerStaffIdentityRow,
  TrainerBroadcastSummaryWireData,
  TrainerMembersFilterParams,
  TrainerMembersSortField,
  TrainerMembersStatsWireData,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';

const SORT_COLUMN_ALLOWLIST: Readonly<Record<TrainerMembersSortField, string>> = {
  id: 'm."id"',
  name: 'm."full_name"',
  status: 'm."status"::text',
  expiryDate: 'sub."end_date"',
  progressStatus: 'm."full_name"',
};

const MEMBER_SELECT_JOINS = `
FROM "members" m
INNER JOIN "branches" b ON b."id" = m."branch_id" AND b."deleted_at" IS NULL
LEFT JOIN LATERAL (
  SELECT ms."plan_id", ms."end_date", ms."status", mp."name" AS "plan_name", mp."tier"::text AS "plan_tier", mp."duration_days"
  FROM "member_subscriptions" ms
  INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."deleted_at" IS NULL
  WHERE ms."member_id" = m."id" AND ms."gym_id" = m."gym_id" AND ms."deleted_at" IS NULL
  ORDER BY ms."end_date" DESC, ms."created_at" DESC LIMIT 1
) sub ON true
LEFT JOIN LATERAL (
  SELECT pa."trainer_staff_id", st."full_name" AS "trainer_name", pp."name" AS "package_name",
         pa."total_sessions", pa."completed_sessions", pa."remaining_sessions", pa."start_date", pa."end_date"
  FROM "pt_assignments" pa
  INNER JOIN "staff" st ON st."id" = pa."trainer_staff_id" AND st."deleted_at" IS NULL
  INNER JOIN "pt_packages" pp ON pp."id" = pa."package_id" AND pp."deleted_at" IS NULL
  WHERE pa."member_id" = m."id" AND pa."gym_id" = m."gym_id" AND pa."trainer_staff_id" = $3::uuid AND pa."deleted_at" IS NULL
  ORDER BY pa."created_at" DESC LIMIT 1
) pt ON true
LEFT JOIN LATERAL (
  SELECT dp."id", dp."title", dp."goal", dp."calories_target", dp."protein_g", dp."carbs_g", dp."fats_g", dp."description", dp."plan_json"
  FROM "assigned_diet_plans" adp
  INNER JOIN "diet_plans" dp ON dp."id" = adp."diet_plan_id" AND dp."deleted_at" IS NULL
  WHERE adp."member_id" = m."id" AND adp."gym_id" = m."gym_id" AND adp."deleted_at" IS NULL
  ORDER BY adp."created_at" DESC LIMIT 1
) diet ON true
LEFT JOIN LATERAL (
  SELECT wp."id", wp."title", wp."level"::text AS "level", wp."duration", wp."goal", wp."days_count", wp."plan_json"
  FROM "assigned_workout_plans" awp
  INNER JOIN "workout_plans" wp ON wp."id" = awp."workout_plan_id" AND wp."deleted_at" IS NULL
  WHERE awp."member_id" = m."id" AND awp."gym_id" = m."gym_id" AND awp."deleted_at" IS NULL
  ORDER BY awp."created_at" DESC LIMIT 1
) wk ON true
LEFT JOIN LATERAL (
  SELECT bl."is_active", bl."reason" FROM "member_blacklist_entries" bl
  WHERE bl."member_id" = m."id" AND bl."gym_id" = m."gym_id" AND bl."is_active" = true AND bl."deleted_at" IS NULL
  ORDER BY bl."created_at" DESC LIMIT 1
) blk ON true`;

const MEMBER_PROJECTION = `
SELECT m."id", m."member_code", m."full_name", m."email", m."phone", m."gender", m."address",
       b."name" AS "branch_name", sub."plan_id", sub."plan_name", sub."plan_tier", sub."duration_days",
       m."status"::text AS "status", m."joined_date", sub."end_date" AS "expiry_date", m."photo_url",
       m."created_at", m."emergency_contact_name", m."emergency_contact_phone", m."blood_group", m."medical_history",
       pt."trainer_staff_id" AS "pt_trainer_staff_id", pt."trainer_name" AS "pt_trainer_name",
       pt."package_name" AS "pt_package_name", pt."total_sessions" AS "pt_total_sessions",
       pt."completed_sessions" AS "pt_completed_sessions", pt."remaining_sessions" AS "pt_remaining_sessions",
       pt."start_date" AS "pt_start_date", pt."end_date" AS "pt_end_date",
       diet."id" AS "assigned_diet_id", diet."title" AS "assigned_diet_title", diet."goal" AS "assigned_diet_goal",
       diet."calories_target" AS "assigned_diet_calories", diet."protein_g" AS "assigned_diet_protein",
       diet."carbs_g" AS "assigned_diet_carbs", diet."fats_g" AS "assigned_diet_fats",
       diet."description" AS "assigned_diet_desc", diet."plan_json" AS "assigned_diet_plan_json",
       wk."id" AS "assigned_workout_id", wk."title" AS "assigned_workout_title", wk."level" AS "assigned_workout_level",
       wk."duration" AS "assigned_workout_duration", wk."goal" AS "assigned_workout_goal",
       wk."days_count" AS "assigned_workout_days", wk."plan_json" AS "assigned_workout_plan_json",
       COALESCE(blk."is_active", false) AS "is_blacklisted", blk."reason" AS "blacklist_reason"`;

const ASSIGNED_PREDICATE = `
  m."gym_id" = $1::uuid
  AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
  AND m."deleted_at" IS NULL
  AND EXISTS (
    SELECT 1 FROM "pt_assignments" pax
    WHERE pax."member_id" = m."id" AND pax."gym_id" = $1::uuid AND pax."trainer_staff_id" = $3::uuid AND pax."deleted_at" IS NULL
  )`;

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Read-only repository scoping member visibility strictly to trainer-assigned PT members. */
@Injectable()
export class TrainerMembersReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity linked to authenticated JWT user_id. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawTrainerStaffIdentityRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "full_name", "primary_branch_id" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawTrainerStaffIdentityRow[];
    return rows[0] ?? null;
  }

  /** Queries paginated trainer-assigned members with allowlisted sorting and parameterized filters. */
  async findAssignedMembers(params: TrainerMembersFilterParams): Promise<{ rows: RawTrainerMemberRow[]; total: number }> {
    if (params.progressStatus !== 'All') return { rows: [], total: 0 };
    const values: unknown[] = [params.gymId, params.branchId, params.trainerStaffId];
    const predicates = [ASSIGNED_PREDICATE];
    if (params.search.length > 0) {
      values.push(`%${escapeLikePattern(params.search)}%`);
      const p = `$${values.length}`;
      predicates.push(`(m."full_name" ILIKE ${p} ESCAPE '\\' OR m."phone" ILIKE ${p} ESCAPE '\\' OR m."email" ILIKE ${p} ESCAPE '\\')`);
    }
    this.appendStatusPredicate(params.status, predicates);
    const whereClause = predicates.join(' AND ');
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "members" m WHERE ${whereClause}`,
      values,
    )) as Array<{ total?: number }>;
    const total = Number(countRows[0]?.total ?? 0);
    if (total === 0) return { rows: [], total: 0 };
    const sortCol = SORT_COLUMN_ALLOWLIST[params.sortBy];
    const dir = params.sortDirection === 'asc' ? 'ASC' : 'DESC';
    const offset = (params.page - 1) * params.limit;
    const rows = (await ds.manager.query(
      `${MEMBER_PROJECTION} ${MEMBER_SELECT_JOINS} WHERE ${whereClause}
       ORDER BY ${sortCol} ${dir} NULLS LAST, m."id" ASC LIMIT $${values.length + 1}::int OFFSET $${values.length + 2}::int`,
      [...values, params.limit, offset],
    )) as RawTrainerMemberRow[];
    return { rows, total };
  }

  /** Fetches single assigned member detail (never selects aadhaar_encrypted). */
  async findAssignedMemberById(gymId: string, branchId: string | null, trainerStaffId: string, memberId: string): Promise<RawTrainerMemberRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `${MEMBER_PROJECTION} ${MEMBER_SELECT_JOINS} WHERE ${ASSIGNED_PREDICATE} AND m."id" = $4::uuid LIMIT 1`,
      [gymId, branchId, trainerStaffId, memberId],
    )) as RawTrainerMemberRow[];
    return rows[0] ?? null;
  }

  /** Aggregates KPI counts strictly across caller's assigned roster. */
  async aggregateStats(gymId: string, branchId: string | null, trainerStaffId: string): Promise<TrainerMembersStatsWireData> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total",
              COUNT(*) FILTER (WHERE m."status" = 'ACTIVE'::members_status_enum)::int AS "active",
              COUNT(*) FILTER (WHERE m."cached_due_minor" > 0)::int AS "pending",
              COUNT(*) FILTER (WHERE m."status" = 'EXPIRED'::members_status_enum)::int AS "expired"
       FROM "members" m WHERE ${ASSIGNED_PREDICATE}`,
      [gymId, branchId, trainerStaffId],
    )) as TrainerMembersStatsWireData[];
    return rows[0] ?? { total: 0, active: 0, pending: 0, expired: 0 };
  }

  /** Returns audience counts for broadcast modal (attentionCount = 0 honestly per missing progress_status column). */
  async getBroadcastSummary(gymId: string, branchId: string | null, trainerStaffId: string): Promise<TrainerBroadcastSummaryWireData> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "totalCount" FROM "members" m WHERE ${ASSIGNED_PREDICATE}`,
      [gymId, branchId, trainerStaffId],
    )) as Array<{ totalCount?: number }>;
    const totalCount = Number(rows[0]?.totalCount ?? 0);
    return { totalCount, ptCount: totalCount, attentionCount: 0 };
  }

  private appendStatusPredicate(status: TrainerMembersFilterParams['status'], predicates: string[]): void {
    if (status === 'ACTIVE') predicates.push(`m."status" = 'ACTIVE'::members_status_enum`);
    else if (status === 'EXPIRED') predicates.push(`m."status" = 'EXPIRED'::members_status_enum`);
    else if (status === 'PENDING') predicates.push(`m."cached_due_minor" > 0`);
    else if (status === 'NEW') predicates.push(`m."joined_date" >= (CURRENT_DATE - INTERVAL '30 days')`);
    else if (status === 'EXPIRING_SOON') {
      predicates.push(`EXISTS (SELECT 1 FROM "member_subscriptions" msx WHERE msx."member_id" = m."id" AND msx."gym_id" = m."gym_id" AND msx."status" = 'ACTIVE'::member_subs_status_enum AND msx."end_date" BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days') AND msx."deleted_at" IS NULL)`);
    }
  }
}
