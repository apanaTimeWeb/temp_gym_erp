// RESPONSIBILITY: Authorized same-DB read-only SQL repository joining assigned_workout_plans, members & workout_plans (Rules 7, 39A, 56, 63, 71, 89).
// FLOW: QueryService -> ReadRepository -> single bounded QueryRunner -> TENANT_DB SELECT (zero writes).
import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { escapeAssignmentLikePattern } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-domain/manager-assigned-workout-plans.domain';

import type {
  AssignedWorkoutPlanListFilter,
  AssignedWorkoutPlanRow,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-types/manager-assigned-workout-plans.types';
import type { QueryRunner } from 'typeorm';

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

@Injectable()
export class ManagerAssignedWorkoutPlansReadRepository {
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

  async findPaginated(
    filter: AssignedWorkoutPlanListFilter,
  ): Promise<{ rows: AssignedWorkoutPlanRow[]; total: number }> {
    return this.withRunner(async (runner) => {
      const params: unknown[] = [filter.gymId];
      const where: string[] = ['awp."gym_id" = $1::uuid', 'awp."deleted_at" IS NULL'];

      if (filter.activeOnly === true) {
        const tzRows = (await runner.query(
          `SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL LIMIT 1`,
          [filter.gymId],
        )) as Array<{ business_timezone?: string }>;
        const rawTz = tzRows[0]?.business_timezone;
        const tz = rawTz && isValidIanaTimezone(rawTz) ? rawTz : DEFAULT_TIMEZONE;
        params.push(tz);
        where.push(`(awp."end_date" IS NULL OR awp."end_date" >= (now() AT TIME ZONE $${params.length})::date)`);
      }
      if (filter.search && filter.search.trim().length > 0) {
        params.push(`%${escapeAssignmentLikePattern(filter.search.trim())}%`);
        const qIdx = `$${params.length}`;
        where.push(`(COALESCE(m."full_name", '') ILIKE ${qIdx} ESCAPE '\\' OR COALESCE(wp."title", '') ILIKE ${qIdx} ESCAPE '\\')`);
      }

      const fromSql = `
        FROM "assigned_workout_plans" awp
        LEFT JOIN "members" m
          ON m."id" = awp."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
        LEFT JOIN "workout_plans" wp
          ON wp."id" = awp."workout_plan_id" AND wp."gym_id" = $1::uuid AND wp."deleted_at" IS NULL
        WHERE ${where.join(' AND ')}
      `;

      const countRows = (await runner.query(`SELECT COUNT(*)::int AS total ${fromSql}`, params)) as Array<{ total: number }>;
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const limitIdx = params.length + 1;
      const offsetIdx = params.length + 2;
      const dataParams = [...params, filter.limit, (filter.page - 1) * filter.limit];
      const rows = (await runner.query(
        `SELECT
           awp."id",
           m."full_name" AS member_name,
           wp."title" AS plan_name,
           to_char(awp."start_date", 'YYYY-MM-DD') AS start_date
         ${fromSql}
         ORDER BY awp."start_date" DESC, awp."created_at" DESC, awp."id" DESC
         LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        dataParams,
      )) as AssignedWorkoutPlanRow[];

      return { rows, total };
    });
  }
}
