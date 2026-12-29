// RESPONSIBILITY: Parameterized read-only SQL queries on TENANT_DB.exercises with allowlisted sorting (Rules 0G, 7, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB.exercises.

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawTrainerExerciseRow,
  TrainerExerciseFilterParams,
  TrainerExerciseSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';

const SORT_ALLOWLIST: Readonly<Record<TrainerExerciseSortField, string>> = {
  name: '"name"',
  category: 'COALESCE("category", "muscle_group")',
  difficulty: '"difficulty"::text',
};

const SELECT_COLS = `"id", "name", "muscle_group", "muscle_groups", "equipment", "difficulty"::text AS "difficulty", "category", "instructions", "deleted_at"`;

/** Escapes PostgreSQL LIKE/ILIKE wildcard characters so user search behaves literally (Rule 92). */
function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (match) => `\\${match}`);
}

/** Read-only repository enforcing gym_id + deleted_at IS NULL on every query. */
@Injectable()
export class TrainerExerciseReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries filtered, sorted, paginated gym exercises. */
  async findExercises(params: TrainerExerciseFilterParams): Promise<{ rows: RawTrainerExerciseRow[]; total: number }> {
    const values: unknown[] = [params.gymId];
    const predicates: string[] = [`"gym_id" = $1::uuid`, `"deleted_at" IS NULL`];
    if (params.search.length > 0) {
      values.push(`%${escapeLikePattern(params.search)}%`);
      const p = `$${values.length}`;
      predicates.push(`("name" ILIKE ${p} ESCAPE '\\' OR "muscle_group" ILIKE ${p} ESCAPE '\\' OR COALESCE("category", '') ILIKE ${p} ESCAPE '\\')`);
    }
    if (params.category && params.category !== 'All') {
      values.push(params.category);
      const p = `$${values.length}`;
      predicates.push(`(LOWER(COALESCE("category", '')) = LOWER(${p}) OR LOWER("muscle_group") = LOWER(${p}) OR LOWER("difficulty"::text) = LOWER(${p}))`);
    }
    const whereClause = predicates.join(' AND ');
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "exercises" WHERE ${whereClause}`,
      values,
    )) as Array<{ total?: number }>;
    const total = Number(countRows[0]?.total ?? 0);
    if (total === 0) return { rows: [], total: 0 };

    const sortCol = SORT_ALLOWLIST[params.sortBy];
    const dir = params.sortDirection === 'desc' ? 'DESC' : 'ASC';
    const offset = (params.page - 1) * params.limit;
    const rows = (await ds.manager.query(
      `SELECT ${SELECT_COLS} FROM "exercises" WHERE ${whereClause}
       ORDER BY ${sortCol} ${dir}, "id" ASC LIMIT $${values.length + 1}::int OFFSET $${values.length + 2}::int`,
      [...values, params.limit, offset],
    )) as RawTrainerExerciseRow[];
    return { rows, total };
  }

  /** Fetches single active gym exercise by ID. */
  async findById(gymId: string, id: string): Promise<RawTrainerExerciseRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT ${SELECT_COLS} FROM "exercises" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [id, gymId],
    )) as RawTrainerExerciseRow[];
    return rows[0] ?? null;
  }

  /** Checks case-insensitive active duplicate name inside the same gym (mirrors UQ_exercises_gym_name_active). */
  async existsByName(gymId: string, name: string, excludeId?: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const values: unknown[] = [gymId, name];
    const excludeClause = excludeId ? ` AND "id" <> $3::uuid` : '';
    if (excludeId) values.push(excludeId);
    const rows = (await ds.manager.query(
      `SELECT 1 FROM "exercises" WHERE "gym_id" = $1::uuid AND lower("name") = lower($2) AND "deleted_at" IS NULL${excludeClause} LIMIT 1`,
      values,
    )) as Array<Record<string, unknown>>;
    return rows.length > 0;
  }
}
