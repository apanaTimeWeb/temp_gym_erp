// RESPONSIBILITY: Concern-split TENANT_DB lookup queries for plans, trainers, diets, workouts, payments, and attendance (Rules 7, 21, 39A).
// FLOW: QueryService -> LookupsRepository -> TENANT_DB read-only catalog & history queries.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { MANAGER_MEMBERS_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';

import type {
  RawAttendanceRow,
  RawDietPlanRow,
  RawPaymentRow,
  RawPlanRow,
  RawWorkoutPlanRow,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';

/** Read-only lookup repository serving member profile sub-tabs and dropdown catalogs. */
@Injectable()
export class ManagerMembersDirectoryLookupsRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Lists active gym membership plans. */
  async findActivePlans(gymId: string): Promise<RawPlanRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "name", "duration_days", "price_minor", "price_1_month_minor", "price_3_month_minor",
              "price_6_month_minor", "price_12_month_minor", "price_custom_minor", "joining_fee_minor",
              "tax_rate_bps", "pt_sessions_included", "freeze_allowed"
       FROM "membership_plans" WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
       ORDER BY "name" ASC`,
      [gymId],
    );
    return extractReturningRows<RawPlanRow>(raw);
  }

  /** Fetches a single active plan in caller gym scope for authoritative pricing. */
  async findPlanById(gymId: string, planId: string): Promise<RawPlanRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "name", "duration_days", "price_minor", "price_1_month_minor", "price_3_month_minor",
              "price_6_month_minor", "price_12_month_minor", "price_custom_minor", "joining_fee_minor",
              "tax_rate_bps", "pt_sessions_included", "freeze_allowed"
       FROM "membership_plans" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [planId, gymId],
    );
    return extractReturningRows<RawPlanRow>(raw)[0] ?? null;
  }

  /** Lists active branch trainers/staff (`staff.primary_branch_id`). */
  async findBranchTrainers(gymId: string, branchId: string): Promise<Array<{ id: string; name: string; role: string }>> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const raw: unknown = await ds.query(
      `SELECT s."id", s."full_name" AS "name", s."role_code" AS "role"
       FROM "staff" s
       WHERE s."gym_id" = $1::uuid AND s."primary_branch_id" = $2::uuid AND s."status" = 'ACTIVE' AND s."deleted_at" IS NULL
       ORDER BY s."full_name" ASC`,
      [gymId, branchId],
    );
    return extractReturningRows<{ id: string; name: string; role: string }>(raw);
  }

  /** Lists active gym diet plan templates. */
  async findDietPlans(gymId: string): Promise<RawDietPlanRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "title", "description", "goal", "calories_target", "protein_g", "carbs_g", "fats_g", "plan_json"
       FROM "diet_plans" WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
       ORDER BY "title" ASC`,
      [gymId],
    );
    return extractReturningRows<RawDietPlanRow>(raw);
  }

  /** Lists active gym workout plan templates. */
  async findWorkoutPlans(gymId: string): Promise<RawWorkoutPlanRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "title", "goal", "level", "days_count", "duration", "plan_json"
       FROM "workout_plans" WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
       ORDER BY "title" ASC`,
      [gymId],
    );
    return extractReturningRows<RawWorkoutPlanRow>(raw);
  }

  /** Fetches member payment history strictly within caller gym+branch scope. */
  async findMemberPayments(gymId: string, branchId: string, memberId: string, limit: number = MANAGER_MEMBERS_LIMITS.HISTORY_LIMIT): Promise<RawPaymentRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "amount_minor", "paid_at", "created_at", "method", "status", "invoice_number"
       FROM "payments"
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "member_id" = $3::uuid AND "deleted_at" IS NULL
       ORDER BY COALESCE("paid_at", "created_at") DESC, "id" ASC LIMIT $4::int`,
      [gymId, branchId, memberId, limit],
    );
    return extractReturningRows<RawPaymentRow>(raw);
  }

  /** Fetches member attendance history strictly within caller gym+branch scope. */
  async findMemberAttendance(gymId: string, branchId: string, memberId: string): Promise<RawAttendanceRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "attendance_date", "check_in_at", "subject_type"
       FROM "attendance_records"
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "subject_type" = 'MEMBER'
         AND "subject_id" = $3::uuid AND "deleted_at" IS NULL
       ORDER BY "attendance_date" DESC, "id" ASC LIMIT ${MANAGER_MEMBERS_LIMITS.HISTORY_LIMIT}`,
      [gymId, branchId, memberId],
    );
    return extractReturningRows<RawAttendanceRow>(raw);
  }
}
