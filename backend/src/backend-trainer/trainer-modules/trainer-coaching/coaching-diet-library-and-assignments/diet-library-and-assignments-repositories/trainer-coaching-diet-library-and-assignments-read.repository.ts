// RESPONSIBILITY: Scoped read-only SQL queries for TENANT_DB.diet_plans and trainer-assigned members with active diet plan ID (Rules 0G, 7, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB (diet_plans, assigned_diet_plans, staff, members, pt_assignments).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawTrainerDietAssignedMemberRow,
  RawTrainerDietPlanRow,
  RawTrainerDietStaffRow,
  TrainerDietFilterParams,
  TrainerDietSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';

const SORT_COLUMN_ALLOWLIST: Readonly<Record<TrainerDietSortField, string>> = {
  name: 'dp."title"',
  calories: 'COALESCE(dp."calories_target", 0)',
  protein: 'COALESCE(dp."protein_g", 0)',
};

const PLAN_PROJECTION = `
SELECT dp."id", dp."title", dp."goal", dp."calories_target", dp."protein_g", dp."carbs_g", dp."fats_g",
       dp."description", dp."is_active", dp."deletion_requested", dp."deletion_reason", dp."plan_json", dp."created_by_name"`;

/** Escapes PostgreSQL LIKE/ILIKE wildcard characters so user search behaves literally (Rule 92). */
function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (match) => `\\${match}`);
}

/** Read-only repository enforcing gym_id, branch_id, and deleted_at IS NULL on all diet library queries. */
@Injectable()
export class TrainerDietReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity linked to authenticated JWT user_id. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawTrainerDietStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "full_name" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawTrainerDietStaffRow[];
    return rows[0] ?? null;
  }

  /** Lists paginated diet plans with search, goal filter, and allowlisted sorting. */
  async findDietPlans(params: TrainerDietFilterParams): Promise<{ rows: RawTrainerDietPlanRow[]; total: number }> {
    const values: unknown[] = [params.gymId];
    const predicates: string[] = ['dp."gym_id" = $1::uuid', 'dp."deleted_at" IS NULL'];
    if (params.branchId) {
      values.push(params.branchId);
      predicates.push(`(dp."branch_id" = $${values.length}::uuid OR dp."branch_id" IS NULL)`);
    }
    if (params.search.length > 0) {
      values.push(`%${escapeLikePattern(params.search)}%`);
      predicates.push(`dp."title" ILIKE $${values.length} ESCAPE '\\'`);
    }
    if (params.goal.length > 0 && params.goal.toLowerCase() !== 'all') {
      values.push(params.goal);
      predicates.push(`LOWER(dp."goal") = LOWER($${values.length})`);
    }
    const whereSql = predicates.join(' AND ');
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "diet_plans" dp WHERE ${whereSql}`,
      values,
    )) as Array<{ total: number }>;
    const orderCol = SORT_COLUMN_ALLOWLIST[params.sortBy] ?? 'dp."title"';
    const orderDir = params.sortDirection === 'desc' ? 'DESC' : 'ASC';
    const offset = (params.page - 1) * params.limit;
    const rows = (await ds.manager.query(
      `${PLAN_PROJECTION} FROM "diet_plans" dp WHERE ${whereSql}
       ORDER BY ${orderCol} ${orderDir}, dp."id" ASC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, params.limit, offset],
    )) as RawTrainerDietPlanRow[];
    return { rows, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Fetches one non-deleted diet plan scoped to gym_id. */
  async findDietPlanById(gymId: string, id: string): Promise<RawTrainerDietPlanRow | null> {
    if (!gymId || !id) return null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `${PLAN_PROJECTION} FROM "diet_plans" dp
       WHERE dp."gym_id" = $1::uuid AND dp."id" = $2::uuid AND dp."deleted_at" IS NULL LIMIT 1`,
      [gymId, id],
    )) as RawTrainerDietPlanRow[];
    return rows[0] ?? null;
  }

  /** Checks whether an active diet plan title already exists in the gym. */
  async doesTitleExist(gymId: string, title: string, excludeId?: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const values: unknown[] = [gymId, title];
    const excludeClause = excludeId ? ' AND "id" <> $3::uuid' : '';
    if (excludeId) values.push(excludeId);
    const rows = (await ds.manager.query(
      `SELECT 1 FROM "diet_plans"
       WHERE "gym_id" = $1::uuid AND LOWER("title") = LOWER($2) AND "deleted_at" IS NULL${excludeClause} LIMIT 1`,
      values,
    )) as unknown[];
    return rows.length > 0;
  }

  /** Lists active members assigned to this trainer with their latest active assignedDietPlanId. */
  async findAssignedMembers(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
  ): Promise<RawTrainerDietAssignedMemberRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT DISTINCT m."id", m."full_name", active_diet."diet_plan_id" AS "assigned_diet_plan_id"
       FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id" AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid AND pa."deleted_at" IS NULL
       LEFT JOIN LATERAL (
         SELECT adp."diet_plan_id" FROM "assigned_diet_plans" adp
         INNER JOIN "diet_plans" dp ON dp."id" = adp."diet_plan_id" AND dp."deleted_at" IS NULL
         WHERE adp."member_id" = m."id" AND adp."gym_id" = m."gym_id" AND adp."deleted_at" IS NULL
         ORDER BY adp."created_at" DESC LIMIT 1
       ) active_diet ON true
       WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
       ORDER BY m."full_name" ASC, m."id" ASC`,
      [gymId, branchId, trainerStaffId],
    )) as RawTrainerDietAssignedMemberRow[];
  }

  /** Fetches a single member strictly if assigned to this trainer inside scoped gym/branch. */
  async findAuthorizedMember(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
    memberId: string,
  ): Promise<{ id: string; full_name: string } | null> {
    if (!gymId || !memberId) return null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT m."id", m."full_name" FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id" AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid AND pa."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
         AND m."id" = $4::uuid AND m."deleted_at" IS NULL LIMIT 1`,
      [gymId, branchId, trainerStaffId, memberId],
    )) as Array<{ id: string; full_name: string }>;
    return rows[0] ?? null;
  }
}
