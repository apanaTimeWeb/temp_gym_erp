// RESPONSIBILITY: Branch-scoped read SQL repository for trainer_shifts, branch trainers & weekly session stats (Rules 7, 39A, 56, 89).
// FLOW: QueryService / Orchestrator -> ReadRepo -> TenantDataSourceManagerService -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  ScheduleTrainerRow,
  TrainerShiftJoinedRow,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';
import type { EntityManager } from 'typeorm';

const SELECT_SHIFT_COLUMNS = `
  ts."id", ts."staff_id", s."full_name" AS "trainer_name", s."role_code" AS "trainer_role",
  ts."day_of_week", ts."start_time", ts."end_time", ts."status",
  ts."notes", ts."location", ts."substitute_staff_id"
`;

/** Parameterized read repository enforcing gymId + branchId + soft-delete predicates on every query. */
@Injectable()
export class ManagerTrainerScheduleReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Fetches branch staff/trainers optionally filtered by search term. */
  async findBranchTrainers(
    gymId: string,
    branchId: string,
    search?: string,
  ): Promise<ScheduleTrainerRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, branchId];
    let searchSql = '';
    if (search && search.trim().length > 0) {
      params.push(`%${search.trim()}%`);
      searchSql = `AND (s."full_name" ILIKE $3 OR s."role_code" ILIKE $3)`;
    }
    return ds.query(
      `SELECT s."id" AS "trainer_id", s."full_name" AS "trainer_name", s."role_code" AS "trainer_role", s."status" AS "staff_status"
       FROM "branch_staff" bs
       INNER JOIN "staff" s ON s."id" = bs."staff_id" AND s."gym_id" = bs."gym_id" AND s."deleted_at" IS NULL
       WHERE bs."gym_id" = $1::uuid AND bs."branch_id" = $2::uuid AND bs."deleted_at" IS NULL ${searchSql}
       ORDER BY s."full_name" ASC`,
      params,
    );
  }

  /** Fetches all active trainer shifts for caller branch (optionally filtered by weekday 0..6). */
  async findShifts(
    gymId: string,
    branchId: string,
    dayOfWeek?: number,
  ): Promise<TrainerShiftJoinedRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, branchId];
    let dowSql = '';
    if (dayOfWeek !== undefined) {
      params.push(dayOfWeek);
      dowSql = `AND ts."day_of_week" = $3::integer`;
    }
    return ds.query(
      `SELECT ${SELECT_SHIFT_COLUMNS}
       FROM "trainer_shifts" ts
       INNER JOIN "staff" s ON s."id" = ts."staff_id" AND s."gym_id" = ts."gym_id" AND s."deleted_at" IS NULL
       WHERE ts."gym_id" = $1::uuid AND ts."branch_id" = $2::uuid AND ts."deleted_at" IS NULL ${dowSql}
       ORDER BY ts."day_of_week" ASC, ts."start_time" ASC`,
      params,
    );
  }

  /** Fetches a single joined shift strictly inside caller branch scope. */
  async findShiftById(
    gymId: string,
    branchId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<TrainerShiftJoinedRow | null> {
    const runner = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource());
    const rows: TrainerShiftJoinedRow[] = await runner.query(
      `SELECT ${SELECT_SHIFT_COLUMNS}
       FROM "trainer_shifts" ts
       INNER JOIN "staff" s ON s."id" = ts."staff_id" AND s."gym_id" = ts."gym_id" AND s."deleted_at" IS NULL
       WHERE ts."gym_id" = $1::uuid AND ts."branch_id" = $2::uuid AND ts."id" = $3::uuid AND ts."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, branchId, id],
    );
    return rows[0] ?? null;
  }

  /** Reads weekly coaching session & unique enrolled member counts (read-only same-DB aggregate). */
  async fetchWeeklySessionMetrics(
    gymId: string,
    branchId: string,
  ): Promise<{ totalClassesThisWeek: number; totalEnrolledMembers: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows: Array<{ classes_count: string; members_count: string }> = await ds.query(
      `SELECT
         COUNT(*)::text AS "classes_count",
         COUNT(DISTINCT "member_id")::text AS "members_count"
       FROM "coaching_sessions"
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
         AND date_trunc('week', "scheduled_at" AT TIME ZONE 'UTC') = date_trunc('week', now() AT TIME ZONE 'UTC')`,
      [gymId, branchId],
    );
    return {
      totalClassesThisWeek: Number(rows[0]?.classes_count ?? 0),
      totalEnrolledMembers: Number(rows[0]?.members_count ?? 0),
    };
  }

  /** Verifies a staff UUID belongs to caller branch (read-only). */
  async doesTrainerExistInBranch(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    staffId: string,
  ): Promise<boolean> {
    const rows: Array<{ exists: boolean }> = await manager.query(
      `SELECT EXISTS(
         SELECT 1 FROM "branch_staff" bs
         INNER JOIN "staff" s ON s."id" = bs."staff_id" AND s."gym_id" = bs."gym_id" AND s."deleted_at" IS NULL
         WHERE bs."gym_id" = $1::uuid AND bs."branch_id" = $2::uuid AND s."id" = $3::uuid AND bs."deleted_at" IS NULL
       ) AS "exists"`,
      [gymId, branchId, staffId],
    );
    return rows[0]?.exists === true;
  }

  /** Detects overlapping ACTIVE shift windows for the same trainer and weekday (Gate 6.24). */
  async hasOverlappingActiveShift(
    manager: EntityManager,
    params: {
      gymId: string;
      branchId: string;
      staffId: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      excludeId?: string;
    },
  ): Promise<boolean> {
    const sqlParams: unknown[] = [
      params.gymId,
      params.branchId,
      params.staffId,
      params.dayOfWeek,
      params.startTime,
      params.endTime,
    ];
    let excludeSql = '';
    if (params.excludeId) {
      sqlParams.push(params.excludeId);
      excludeSql = `AND "id" <> $7::uuid`;
    }
    const rows: Array<{ exists: boolean }> = await manager.query(
      `SELECT EXISTS(
         SELECT 1 FROM "trainer_shifts"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid
           AND "staff_id" = $3::uuid AND "day_of_week" = $4::integer
           AND "status" = 'ACTIVE'::trainer_shifts_status_enum
           AND "deleted_at" IS NULL
           AND "start_time" < $6 AND "end_time" > $5
           ${excludeSql}
       ) AS "exists"`,
      sqlParams,
    );
    return rows[0]?.exists === true;
  }
}
