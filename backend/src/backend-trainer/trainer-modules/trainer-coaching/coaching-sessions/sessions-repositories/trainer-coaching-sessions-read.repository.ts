// RESPONSIBILITY: Scoped read-only SQL queries for TENANT_DB.coaching_sessions, staff, and PT-assigned members (Rules 0G, 7, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB (coaching_sessions, members, staff, pt_assignments).

import { Injectable } from '@nestjs/common';

import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { buildScheduledAtUtc } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-domain/trainer-coaching-sessions.domain';

import type {
  RawTrainerSessionMemberRow,
  RawTrainerSessionRow,
  RawTrainerSessionStaffRow,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';
import type { EntityManager } from 'typeorm';

const SESSION_SELECT = `
SELECT cs."id", cs."branch_id", cs."member_id", m."full_name" AS "member_name", m."phone" AS "member_phone",
       cs."trainer_staff_id", cs."scheduled_at", cs."duration_minutes", cs."status"::text AS "status", cs."notes"
FROM "coaching_sessions" cs
INNER JOIN "members" m ON m."id" = cs."member_id" AND m."gym_id" = cs."gym_id" AND m."deleted_at" IS NULL`;

/** Read-only repository enforcing gym_id, branch_id, trainer_staff_id, and deleted_at IS NULL on all queries. */
@Injectable()
export class TrainerSessionReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity linked to authenticated JWT user_id. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawTrainerSessionStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "full_name", "primary_branch_id" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawTrainerSessionStaffRow[];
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

  /** Lists active coaching sessions for the trainer optionally filtered by tenant/branch calendar date. */
  async findSessionsForTrainer(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
    date?: string,
    timezone?: string,
  ): Promise<RawTrainerSessionRow[]> {
    const values: unknown[] = [gymId, branchId, trainerStaffId];
    const predicates = [
      'cs."gym_id" = $1::uuid',
      '($2::uuid IS NULL OR cs."branch_id" = $2::uuid)',
      'cs."trainer_staff_id" = $3::uuid',
      'cs."deleted_at" IS NULL',
      `cs."status" <> 'CANCELLED'::coach_sess_status_enum`,
    ];
    if (date) {
      const tz = timezone && isValidIanaTimezone(timezone) ? timezone : await this.findTenantTimezone(gymId, branchId);
      const startUtc = buildScheduledAtUtc(date, '00:00', tz);
      const endUtc = new Date(buildScheduledAtUtc(date, '23:59', tz).getTime() + 59_999);
      values.push(startUtc.toISOString(), endUtc.toISOString());
      predicates.push(`cs."scheduled_at" >= $${values.length - 1}::timestamptz AND cs."scheduled_at" <= $${values.length}::timestamptz`);
    }
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `${SESSION_SELECT} WHERE ${predicates.join(' AND ')} ORDER BY cs."scheduled_at" ASC, cs."id" ASC`,
      values,
    )) as RawTrainerSessionRow[];
  }

  /** Fetches one non-deleted coaching session scoped strictly to gym_id and owning trainer. */
  async findSessionById(
    gymId: string,
    trainerStaffId: string,
    id: string,
  ): Promise<RawTrainerSessionRow | null> {
    if (!gymId || !trainerStaffId || !id) return null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `${SESSION_SELECT}
       WHERE cs."gym_id" = $1::uuid AND cs."trainer_staff_id" = $2::uuid
         AND cs."id" = $3::uuid AND cs."deleted_at" IS NULL LIMIT 1`,
      [gymId, trainerStaffId, id],
    )) as RawTrainerSessionRow[];
    return rows[0] ?? null;
  }

  /** Checks whether another SCHEDULED session overlaps [startUtc, endUtc) for this trainer. */
  async hasOverlappingSession(
    gymId: string,
    trainerStaffId: string,
    startUtc: Date,
    durationMinutes: number,
    excludeId?: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const endUtc = new Date(startUtc.getTime() + durationMinutes * 60_000);
    const values: unknown[] = [gymId, trainerStaffId, startUtc.toISOString(), endUtc.toISOString()];
    const excludeSql = excludeId ? ` AND "id" <> $5::uuid` : '';
    if (excludeId) values.push(excludeId);
    const runner = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource()).manager;
    const rows = (await runner.query(
      `SELECT 1 FROM "coaching_sessions"
       WHERE "gym_id" = $1::uuid
         AND "trainer_staff_id" = $2::uuid
         AND "deleted_at" IS NULL
         AND "status" = 'SCHEDULED'::coach_sess_status_enum
         AND "scheduled_at" < $4::timestamptz
         AND ("scheduled_at" + ("duration_minutes" || ' minutes')::interval) > $3::timestamptz${excludeSql}
       LIMIT 1`,
      values,
    )) as unknown[];
    return rows.length > 0;
  }

  /** Lists active PT-assigned members with remaining/total PT session counts. */
  async findAssignedMembers(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
  ): Promise<RawTrainerSessionMemberRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT DISTINCT m."id", m."full_name", m."phone",
              pa."remaining_sessions", pa."total_sessions"
       FROM "members" m
       INNER JOIN LATERAL (
         SELECT p."remaining_sessions", p."total_sessions"
         FROM "pt_assignments" p
         WHERE p."member_id" = m."id" AND p."gym_id" = m."gym_id"
           AND p."trainer_staff_id" = $3::uuid AND p."deleted_at" IS NULL
         ORDER BY p."created_at" DESC LIMIT 1
       ) pa ON true
       WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
       ORDER BY m."full_name" ASC, m."id" ASC`,
      [gymId, branchId, trainerStaffId],
    )) as RawTrainerSessionMemberRow[];
  }

  /** Verifies a member belongs to this trainer inside scoped gym/branch. */
  async isMemberAssignedToTrainer(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
    memberId: string,
  ): Promise<boolean> {
    if (!gymId || !trainerStaffId || !memberId) return false;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT 1 FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id" AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid AND pa."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
         AND m."id" = $4::uuid AND m."deleted_at" IS NULL LIMIT 1`,
      [gymId, branchId, trainerStaffId, memberId],
    )) as unknown[];
    return rows.length > 0;
  }
}
