// RESPONSIBILITY: Scoped read-only SQL queries for TENANT_DB.workout_plans and trainer-assigned members (Rules 0G, 7, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB (workout_plans, staff, members, pt_assignments).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawTrainerAssignedMemberRow,
  RawTrainerStaffRow,
  RawTrainerWorkoutPlanRow,
  TrainerWorkoutPlanFilterParams,
  TrainerWorkoutPlanSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';

const SORT_COLUMN_ALLOWLIST: Readonly<Record<TrainerWorkoutPlanSortField, string>> = {
  name: 'wp."title"',
  category: 'COALESCE(wp."goal", \'\')',
  difficulty: 'wp."level"::text',
};

const PLAN_PROJECTION = `
SELECT wp."id", wp."title", wp."goal", wp."level"::text AS "level",
       wp."days_count", wp."exercises_count", wp."duration", wp."tags",
       wp."is_active", wp."plan_json", wp."created_at", wp."updated_at"`;

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Read-only repository enforcing gym_id, branch_id, and deleted_at IS NULL on all workout plan queries. */
@Injectable()
export class TrainerWorkoutPlanReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity linked to authenticated JWT user_id. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawTrainerStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "full_name", "primary_branch_id"
       FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL
       LIMIT 1`,
      [gymId, userId],
    )) as RawTrainerStaffRow[];
    return rows[0] ?? null;
  }

  /** Lists paginated active/inactive workout plans for the current gym with allowlisted sorting. */
  async findPlans(
    params: TrainerWorkoutPlanFilterParams,
  ): Promise<{ rows: RawTrainerWorkoutPlanRow[]; total: number }> {
    const values: unknown[] = [params.gymId];
    const predicates: string[] = ['wp."gym_id" = $1::uuid', 'wp."deleted_at" IS NULL'];
    if (params.branchId) {
      values.push(params.branchId);
      predicates.push(`(wp."branch_id" = $${values.length}::uuid OR wp."branch_id" IS NULL)`);
    }
    if (params.search.length > 0) {
      values.push(`%${escapeLikePattern(params.search)}%`);
      const p = `$${values.length}`;
      predicates.push(`(wp."title" ILIKE ${p} ESCAPE '\\' OR COALESCE(wp."goal", '') ILIKE ${p} ESCAPE '\\')`);
    }
    if (params.category.length > 0 && params.category.toLowerCase() !== 'all') {
      values.push(params.category);
      const p = `$${values.length}`;
      predicates.push(
        `(LOWER(COALESCE(wp."goal", '')) = LOWER(${p}) OR wp."tags" @> jsonb_build_array(${p}::text))`,
      );
    }
    const whereSql = predicates.join(' AND ');
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "workout_plans" wp WHERE ${whereSql}`,
      values,
    )) as Array<{ total: number }>;
    const orderCol = SORT_COLUMN_ALLOWLIST[params.sortBy] ?? 'wp."title"';
    const orderDir = params.sortDirection === 'desc' ? 'DESC' : 'ASC';
    const offset = (params.page - 1) * params.limit;
    const rows = (await ds.manager.query(
      `${PLAN_PROJECTION}
       FROM "workout_plans" wp
       WHERE ${whereSql}
       ORDER BY ${orderCol} ${orderDir}, wp."id" ASC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, params.limit, offset],
    )) as RawTrainerWorkoutPlanRow[];
    return { rows, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Fetches a single non-deleted workout plan by ID scoped strictly to gym_id. */
  async findPlanById(gymId: string, id: string): Promise<RawTrainerWorkoutPlanRow | null> {
    if (!gymId || !id) return null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `${PLAN_PROJECTION}
       FROM "workout_plans" wp
       WHERE wp."gym_id" = $1::uuid AND wp."id" = $2::uuid AND wp."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, id],
    )) as RawTrainerWorkoutPlanRow[];
    return rows[0] ?? null;
  }

  /** Checks whether another active plan in the same gym shares the given title (case-insensitive). */
  async doesTitleExist(gymId: string, title: string, excludeId?: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const values: unknown[] = [gymId, title];
    const excludeClause = excludeId ? ' AND "id" <> $3::uuid' : '';
    if (excludeId) values.push(excludeId);
    const rows = (await ds.manager.query(
      `SELECT 1 FROM "workout_plans"
       WHERE "gym_id" = $1::uuid AND LOWER("title") = LOWER($2) AND "deleted_at" IS NULL${excludeClause}
       LIMIT 1`,
      values,
    )) as unknown[];
    return rows.length > 0;
  }

  /** Lists active members assigned to this trainer via TENANT_DB.pt_assignments. */
  async findAssignedMembers(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
  ): Promise<RawTrainerAssignedMemberRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT DISTINCT m."id", m."full_name"
       FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id"
        AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid
        AND pa."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid
         AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
         AND m."deleted_at" IS NULL
       ORDER BY m."full_name" ASC, m."id" ASC`,
      [gymId, branchId, trainerStaffId],
    )) as RawTrainerAssignedMemberRow[];
  }

  /** Returns verified subset of memberIds assigned to this trainer inside the scoped gym/branch. */
  async findAuthorizedMemberIds(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
    memberIds: string[],
  ): Promise<string[]> {
    if (memberIds.length === 0) return [];
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT DISTINCT m."id"
       FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id"
        AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid
        AND pa."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid
         AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
         AND m."deleted_at" IS NULL
         AND m."id" = ANY($4::uuid[])`,
      [gymId, branchId, trainerStaffId, memberIds],
    )) as Array<{ id: string }>;
    return rows.map((row) => row.id);
  }
}
