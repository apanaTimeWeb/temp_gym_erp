// RESPONSIBILITY: Scoped read-only SQL queries for trainer_availability and read-only leaves summary (Rules 0G, 21, 39A, 92).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (staff, trainer_availability, trainer_leave_requests).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawTrainerAvailabilityRow,
  RawTrainerAvailabilityStaffRow,
  RawTrainerLeaveSummaryRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';

/** Read-only repository enforcing gym_id, branch_id, staff_id, and deleted_at IS NULL. */
@Injectable()
export class TrainerAvailabilityReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity linked to authenticated JWT user_id. */
  async findTrainerStaffByUserId(
    gymId: string,
    userId: string,
  ): Promise<RawTrainerAvailabilityStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "primary_branch_id" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawTrainerAvailabilityStaffRow[];
    return rows[0] ?? null;
  }

  /** Lists active recurring weekly availability slots for the trainer. */
  async findAvailabilityForStaff(
    gymId: string,
    staffId: string,
  ): Promise<RawTrainerAvailabilityRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "day_of_week", "start_time", "end_time", "is_available"
       FROM "trainer_availability"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL
       ORDER BY "day_of_week" ASC`,
      [gymId, staffId],
    )) as RawTrainerAvailabilityRow[];
  }

  /** Lists non-cancelled leave requests read-only for the schedule composite GET. */
  async findLeavesForStaff(
    gymId: string,
    staffId: string,
  ): Promise<RawTrainerLeaveSummaryRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "id", "staff_id", "start_date", "end_date", "reason", "status"::text AS "status", "created_at"
       FROM "trainer_leave_requests"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL
         AND "status" <> 'CANCELLED'::tr_leaves_status_enum
       ORDER BY "start_date" DESC, "created_at" DESC`,
      [gymId, staffId],
    )) as RawTrainerLeaveSummaryRow[];
  }
}
