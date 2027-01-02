// RESPONSIBILITY: Executes tenant-scoped parameterized TENANT_DB reads for Member Portal with gym_id & deleted_at guards on every table (Rules 16, 21, 92).
// FLOW: MemberAccountOverviewQueryService / CommandService -> MemberAccountOverviewReadRepository -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { MEMBER_ACCOUNT_OVERVIEW_LIMITS } from '@/backend-member/member-modules/member-account/account-overview/account-overview-constants/member-account-overview.constants';

import type { MemberIdentityRow } from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';
import type { DataSource, EntityManager } from 'typeorm';

type Queryable = DataSource | EntityManager;

/** Read-only repository isolating all TENANT_DB SELECT statements with strict dual predicates. */
@Injectable()
export class MemberAccountOverviewReadRepository {
  /** Resolves the active member profile linked to the authenticated JWT userId inside gymId. */
  async findMemberByUserId(
    db: Queryable,
    gymId: string,
    userId: string,
  ): Promise<MemberIdentityRow | null> {
    const rows = (await db.query(
      `SELECT m."id", m."branch_id", m."member_code", m."full_name", m."email", m."phone",
              m."status"::text AS "status", m."joined_date"::text AS "joined_date",
              m."address", m."blood_group", m."emergency_contact_name", m."emergency_contact_phone",
              m."photo_url", m."cached_paid_minor", m."cached_due_minor", m."currency",
              b."name" AS "branch_name", b."timezone" AS "branch_timezone"
       FROM "members" m
       LEFT JOIN "branches" b ON b."id" = m."branch_id" AND b."gym_id" = m."gym_id" AND b."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid AND m."user_id" = $2::uuid AND m."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, userId],
    )) as MemberIdentityRow[];
    return rows[0] ?? null;
  }

  /** Fetches member dashboard slices in parallel with gym_id & soft-delete predicates on all tables. */
  async findDashboardSlices(
    db: Queryable,
    gymId: string,
    memberId: string,
    userId: string,
    monthStart: string,
  ): Promise<{
    activeSub: Record<string, unknown> | null;
    visitsThisMonth: number;
    unreadNotifications: number;
  }> {
    const [activeSubRows, attCountRows, notifCountRows] = await Promise.all([
      db.query(
        `SELECT s."id", p."name" AS "plan_name", s."start_date"::text AS "start_date",
                s."end_date"::text AS "end_date", s."status"::text AS "status",
                s."total_minor", s."paid_minor", s."due_minor", s."currency"
         FROM "member_subscriptions" s
         LEFT JOIN "membership_plans" p ON p."id" = s."plan_id" AND p."gym_id" = s."gym_id" AND p."deleted_at" IS NULL
         WHERE s."gym_id" = $1::uuid AND s."member_id" = $2::uuid AND s."deleted_at" IS NULL
         ORDER BY s."end_date" DESC, s."created_at" DESC
         LIMIT 1`,
        [gymId, memberId],
      ) as Promise<Array<Record<string, unknown>>>,
      db.query(
        `SELECT COUNT(*)::int AS "cnt"
         FROM "attendance_records"
         WHERE "gym_id" = $1::uuid AND "subject_type" = 'MEMBER' AND "subject_id" = $2::uuid
           AND "attendance_date" >= $3::date AND "deleted_at" IS NULL`,
        [gymId, memberId, monthStart],
      ) as Promise<Array<{ cnt: number }>>,
      db.query(
        `SELECT COUNT(*)::int AS "cnt"
         FROM "notifications"
         WHERE "gym_id" = $1::uuid AND "recipient_user_id" = $2::uuid AND "read_at" IS NULL AND "deleted_at" IS NULL`,
        [gymId, userId],
      ) as Promise<Array<{ cnt: number }>>,
    ]);

    return {
      activeSub: activeSubRows[0] ?? null,
      visitsThisMonth: Number(attCountRows[0]?.cnt ?? 0),
      unreadNotifications: Number(notifCountRows[0]?.cnt ?? 0),
    };
  }

  async findMemberships(
    db: Queryable,
    gymId: string,
    memberId: string,
  ): Promise<Array<Record<string, unknown>>> {
    return (await db.query(
      `SELECT s."id", p."name" AS "plan_name", s."start_date"::text AS "start_date",
              s."end_date"::text AS "end_date", s."status"::text AS "status",
              s."total_minor", s."paid_minor", s."due_minor", s."currency",
              s."freeze_from"::text AS "freeze_from", s."freeze_until"::text AS "freeze_until"
       FROM "member_subscriptions" s
       LEFT JOIN "membership_plans" p ON p."id" = s."plan_id" AND p."gym_id" = s."gym_id" AND p."deleted_at" IS NULL
       WHERE s."gym_id" = $1::uuid AND s."member_id" = $2::uuid AND s."deleted_at" IS NULL
       ORDER BY s."start_date" DESC, s."created_at" DESC
       LIMIT ${MEMBER_ACCOUNT_OVERVIEW_LIMITS.MEMBERSHIPS_MAX}`,
      [gymId, memberId],
    )) as Array<Record<string, unknown>>;
  }

  async findAttendance(
    db: Queryable,
    gymId: string,
    memberId: string,
  ): Promise<Array<Record<string, unknown>>> {
    return (await db.query(
      `SELECT "id", "attendance_date"::text AS "attendance_date", "status"::text AS "status",
              "check_in_at", "check_out_at", "check_in_method"::text AS "check_in_method", "session_type"::text AS "session_type"
       FROM "attendance_records"
       WHERE "gym_id" = $1::uuid AND "subject_type" = 'MEMBER' AND "subject_id" = $2::uuid AND "deleted_at" IS NULL
       ORDER BY "attendance_date" DESC, "check_in_at" DESC NULLS LAST
       LIMIT ${MEMBER_ACCOUNT_OVERVIEW_LIMITS.ATTENDANCE_MAX}`,
      [gymId, memberId],
    )) as Array<Record<string, unknown>>;
  }

  async findBookingsSlices(
    db: Queryable,
    gymId: string,
    memberId: string,
  ): Promise<{
    sessions: Array<Record<string, unknown>>;
    ptAssignments: Array<Record<string, unknown>>;
    dietPlans: Array<Record<string, unknown>>;
    workoutPlans: Array<Record<string, unknown>>;
  }> {
    const [sessions, ptAssignments, dietPlans, workoutPlans] = await Promise.all([
      db.query(
        `SELECT cs."id", cs."scheduled_at", cs."duration_minutes", cs."status"::text AS "status",
                cs."notes", st."full_name" AS "trainer_name"
         FROM "coaching_sessions" cs
         LEFT JOIN "staff" st ON st."id" = cs."trainer_staff_id" AND st."gym_id" = cs."gym_id" AND st."deleted_at" IS NULL
         WHERE cs."gym_id" = $1::uuid AND cs."member_id" = $2::uuid AND cs."deleted_at" IS NULL
         ORDER BY cs."scheduled_at" DESC
         LIMIT ${MEMBER_ACCOUNT_OVERVIEW_LIMITS.SESSIONS_MAX}`,
        [gymId, memberId],
      ) as Promise<Array<Record<string, unknown>>>,
      db.query(
        `SELECT pa."id", pa."status"::text AS "status", pa."total_sessions", pa."completed_sessions",
                pa."remaining_sessions", pa."start_date"::text AS "start_date", pa."end_date"::text AS "end_date",
                st."full_name" AS "trainer_name"
         FROM "pt_assignments" pa
         LEFT JOIN "staff" st ON st."id" = pa."trainer_staff_id" AND st."gym_id" = pa."gym_id" AND st."deleted_at" IS NULL
         WHERE pa."gym_id" = $1::uuid AND pa."member_id" = $2::uuid AND pa."deleted_at" IS NULL
         ORDER BY pa."created_at" DESC
         LIMIT ${MEMBER_ACCOUNT_OVERVIEW_LIMITS.PT_ASSIGNMENTS_MAX}`,
        [gymId, memberId],
      ) as Promise<Array<Record<string, unknown>>>,
      db.query(
        `SELECT ad."id", dp."title", dp."goal", dp."calories_target", ad."start_date"::text AS "start_date", ad."end_date"::text AS "end_date"
         FROM "assigned_diet_plans" ad
         INNER JOIN "diet_plans" dp ON dp."id" = ad."diet_plan_id" AND dp."gym_id" = ad."gym_id" AND dp."deleted_at" IS NULL
         WHERE ad."gym_id" = $1::uuid AND ad."member_id" = $2::uuid AND ad."deleted_at" IS NULL
         ORDER BY ad."start_date" DESC
         LIMIT ${MEMBER_ACCOUNT_OVERVIEW_LIMITS.PLANS_MAX}`,
        [gymId, memberId],
      ) as Promise<Array<Record<string, unknown>>>,
      db.query(
        `SELECT aw."id", wp."title", wp."goal", wp."level"::text AS "level", aw."start_date"::text AS "start_date", aw."end_date"::text AS "end_date"
         FROM "assigned_workout_plans" aw
         INNER JOIN "workout_plans" wp ON wp."id" = aw."workout_plan_id" AND wp."gym_id" = aw."gym_id" AND wp."deleted_at" IS NULL
         WHERE aw."gym_id" = $1::uuid AND aw."member_id" = $2::uuid AND aw."deleted_at" IS NULL
         ORDER BY aw."start_date" DESC
         LIMIT ${MEMBER_ACCOUNT_OVERVIEW_LIMITS.PLANS_MAX}`,
        [gymId, memberId],
      ) as Promise<Array<Record<string, unknown>>>,
    ]);
    return { sessions, ptAssignments, dietPlans, workoutPlans };
  }

  async findPayments(
    db: Queryable,
    gymId: string,
    memberId: string,
  ): Promise<Array<Record<string, unknown>>> {
    return (await db.query(
      `SELECT "id", "amount_minor", "gst_amount_minor", "discount_minor", "currency",
              "method"::text AS "method", "status"::text AS "status",
              "invoice_number", "receipt_number", "paid_at", "created_at", "notes"
       FROM "payments"
       WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "deleted_at" IS NULL
       ORDER BY COALESCE("paid_at", "created_at") DESC
       LIMIT ${MEMBER_ACCOUNT_OVERVIEW_LIMITS.PAYMENTS_MAX}`,
      [gymId, memberId],
    )) as Array<Record<string, unknown>>;
  }
}
