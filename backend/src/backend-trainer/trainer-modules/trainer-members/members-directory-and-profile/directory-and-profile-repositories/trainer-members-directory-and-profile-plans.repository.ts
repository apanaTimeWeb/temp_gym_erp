// RESPONSIBILITY: Read-only SQL repository for diet plans, workout plans, attendance calendar, progress logs, and trainer notes (Rules 7, 21, 39A, 92).
// FLOW: QueryService -> PlansRepository -> TENANT_DB (diet_plans, workout_plans, attendance_records, member_progress_logs, trainer_notes).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawDietPlanRow,
  RawMemberAttendanceRow,
  RawMemberProgressRow,
  RawTrainerNoteRow,
  RawWorkoutPlanRow,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';

/** Concern-split read repository handling coaching plans, attendance, progress, and notes. */
@Injectable()
export class TrainerMembersPlansRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Fetches active gym-scoped diet plan templates. */
  async findDietPlans(gymId: string): Promise<RawDietPlanRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "id", "title", "goal", "calories_target", "protein_g", "carbs_g", "fats_g", "description", "plan_json"
       FROM "diet_plans"
       WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
       ORDER BY "title" ASC`,
      [gymId],
    )) as RawDietPlanRow[];
  }

  /** Fetches active gym-scoped workout plan templates. */
  async findWorkoutPlans(gymId: string): Promise<RawWorkoutPlanRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "id", "title", "level"::text AS "level", "duration", "goal", "days_count", "plan_json"
       FROM "workout_plans"
       WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
       ORDER BY "title" ASC`,
      [gymId],
    )) as RawWorkoutPlanRow[];
  }

  /** Fetches current month attendance records for a verified assigned member. */
  async findMemberAttendance(
    gymId: string,
    memberId: string,
    monthStart: string,
    monthEnd: string,
  ): Promise<RawMemberAttendanceRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "attendance_date"::text AS "attendance_date", "status"::text AS "status"
       FROM "attendance_records"
       WHERE "gym_id" = $1::uuid
         AND "subject_type" = 'MEMBER'::attend_subject_type_enum
         AND "subject_id" = $2::uuid
         AND "attendance_date" BETWEEN $3::date AND $4::date
         AND "deleted_at" IS NULL
       ORDER BY "attendance_date" ASC`,
      [gymId, memberId, monthStart, monthEnd],
    )) as RawMemberAttendanceRow[];
  }

  /** Fetches member progress logs excluding encrypted medical notes (Rule 53). */
  async findMemberProgressLogs(gymId: string, memberId: string): Promise<RawMemberProgressRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "id", "member_id", "recorded_date"::text AS "recorded_date",
              "weight_grams", "body_fat_bps", "measurements_json"
       FROM "member_progress_logs"
       WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "deleted_at" IS NULL
       ORDER BY "recorded_date" DESC, "created_at" DESC`,
      [gymId, memberId],
    )) as RawMemberProgressRow[];
  }

  /** Fetches non-deleted trainer observation notes for an assigned member. */
  async findMemberNotes(gymId: string, memberId: string, trainerStaffId: string): Promise<RawTrainerNoteRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "id", "note_text", "created_at"
       FROM "trainer_notes"
       WHERE "gym_id" = $1::uuid
         AND "member_id" = $2::uuid
         AND "trainer_staff_id" = $3::uuid
         AND "deleted_at" IS NULL
       ORDER BY "created_at" DESC`,
      [gymId, memberId, trainerStaffId],
    )) as RawTrainerNoteRow[];
  }

  /** Verifies a diet plan exists and is active in caller's gym before assignment. */
  async doesDietPlanExist(gymId: string, planId: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT 1 FROM "diet_plans" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`,
      [planId, gymId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0;
  }

  /** Verifies a workout plan exists and is active in caller's gym before assignment. */
  async doesWorkoutPlanExist(gymId: string, planId: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT 1 FROM "workout_plans" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`,
      [planId, gymId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0;
  }
}
