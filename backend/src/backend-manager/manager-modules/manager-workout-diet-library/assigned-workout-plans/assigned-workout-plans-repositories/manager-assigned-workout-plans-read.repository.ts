// RESPONSIBILITY: Authorized same-DB read-only SQL repository joining assigned_workout_plans, members & workout_plans (Rules 7, 39A, 56, 89).
// FLOW: QueryService -> ReadRepository -> TenantDataSourceManagerService -> scoped TENANT_DB SELECT (zero writes).
import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  AssignedWorkoutPlanListFilter,
  AssignedWorkoutPlanRow,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-types/manager-assigned-workout-plans.types';

@Injectable()
export class ManagerAssignedWorkoutPlansReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async findPaginated(
    filter: AssignedWorkoutPlanListFilter,
  ): Promise<{ rows: AssignedWorkoutPlanRow[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [filter.gymId];
    const where: string[] = ['awp."gym_id" = $1::uuid', 'awp."deleted_at" IS NULL'];

    if (filter.activeOnly === true) {
      where.push('(awp."end_date" IS NULL OR awp."end_date" >= CURRENT_DATE)');
    }
    if (filter.search && filter.search.trim().length > 0) {
      params.push(`%${filter.search.trim()}%`);
      const qIdx = `$${params.length}`;
      where.push(`(COALESCE(m."full_name", '') ILIKE ${qIdx} OR COALESCE(wp."title", '') ILIKE ${qIdx})`);
    }

    const fromSql = `
      FROM "assigned_workout_plans" awp
      LEFT JOIN "members" m
        ON m."id" = awp."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
      LEFT JOIN "workout_plans" wp
        ON wp."id" = awp."workout_plan_id" AND wp."gym_id" = $1::uuid AND wp."deleted_at" IS NULL
      WHERE ${where.join(' AND ')}
    `;

    const countRows = (await ds.query(`SELECT COUNT(*)::int AS total ${fromSql}`, params)) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const dataParams = [...params, filter.limit, (filter.page - 1) * filter.limit];
    const rows = (await ds.query(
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
  }
}
