// RESPONSIBILITY: Scoped read-only SQL queries for TENANT_DB.trainer_leave_requests and staff lookup (Rules 0G, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB parameterized SQL (zero sibling imports).

import { Injectable } from '@nestjs/common';

import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { TrainerLeaveWireStatus } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';
import type {
  RawLeaveStaffRow,
  RawTrainerLeaveRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository enforcing gym_id, branch_id, staff_id, and deleted_at IS NULL. */
@Injectable()
export class TrainerLeaveReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity linked to authenticated JWT user_id. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawLeaveStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "primary_branch_id" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawLeaveStaffRow[];
    return rows[0] ?? null;
  }

  /** Resolves valid IANA branch timezone, falling back to tenant_settings.business_timezone then Asia/Kolkata. */
  async findTenantTimezone(gymId: string, branchId?: string | null): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    if (branchId) {
      const bRows = (await ds.manager.query(
        `SELECT "timezone" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
        [gymId, branchId],
      )) as Array<{ timezone?: string | null }>;
      const bTz = bRows[0]?.timezone;
      if (bTz && isValidIanaTimezone(bTz)) return bTz;
    }
    const tRows = (await ds.manager.query(
      `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`,
      [gymId],
    )) as Array<{ business_timezone?: string | null }>;
    const tTz = tRows[0]?.business_timezone;
    return tTz && isValidIanaTimezone(tTz) ? tTz : 'Asia/Kolkata';
  }

  /** Lists paginated non-cancelled leave requests for authenticated trainer. */
  async findLeavesPage(input: {
    gymId: string;
    branchId: string | null;
    staffId: string;
    status?: TrainerLeaveWireStatus;
    page: number;
    limit: number;
  }): Promise<{ rows: RawTrainerLeaveRow[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [input.gymId, input.staffId];
    const filters: string[] = [
      `"gym_id" = $1::uuid`,
      `"staff_id" = $2::uuid`,
      `"deleted_at" IS NULL`,
      `"status" <> 'CANCELLED'::tr_leaves_status_enum`,
    ];
    if (input.branchId) {
      params.push(input.branchId);
      filters.push(`"branch_id" = $${params.length}::uuid`);
    }
    if (input.status) {
      params.push(input.status);
      filters.push(`"status" = $${params.length}::tr_leaves_status_enum`);
    }
    const whereClause = filters.join(' AND ');
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "trainer_leave_requests" WHERE ${whereClause}`,
      params,
    )) as Array<{ total: number }>;
    const dataParams = [...params, input.limit, (input.page - 1) * input.limit];
    const rows = (await ds.manager.query(
      `SELECT "id", "staff_id", "start_date", "end_date", "reason", "status"::text AS "status", "created_at"
       FROM "trainer_leave_requests" WHERE ${whereClause}
       ORDER BY "start_date" DESC, "created_at" DESC, "id" DESC
       LIMIT $${dataParams.length - 1}::int OFFSET $${dataParams.length}::int`,
      dataParams,
    )) as RawTrainerLeaveRow[];
    return { rows, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Checks for any active PENDING/APPROVED leave overlapping [startDate, endDate]. */
  async hasOverlappingLeave(gymId: string, staffId: string, startDate: string, endDate: string, manager?: EntityManager): Promise<boolean> {
    const runner = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource()).manager;
    const rows = (await runner.query(
      `SELECT 1 FROM "trainer_leave_requests"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL
         AND "status" IN ('PENDING'::tr_leaves_status_enum, 'APPROVED'::tr_leaves_status_enum)
         AND "start_date" <= $4::date AND "end_date" >= $3::date
       LIMIT 1`,
      [gymId, staffId, startDate, endDate],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0;
  }

  /** Looks up a single leave row inside gym for 404/403/409 withdraw disambiguation. */
  async findLeaveByIdForGym(gymId: string, leaveId: string): Promise<RawTrainerLeaveRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "staff_id", "start_date", "end_date", "reason", "status"::text AS "status", "created_at"
       FROM "trainer_leave_requests"
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, leaveId],
    )) as RawTrainerLeaveRow[];
    return rows[0] ?? null;
  }
}
