// RESPONSIBILITY: Shared SQL joins and parameterized WHERE filter builder strictly local to members-directory repositories (Rules 7, 70).
// FLOW: AdminMembersDirectoryReadRepository -> buildMemberWhereClause() + lateral read-only joins.

import {
  MemberExpiryFilter,
  MemberGenderFilter,
  MemberStatusFilter,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';

import type { TenantDateBounds } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';

/** Base read-only branch + latest non-cancelled subscription join. */
export const MEMBER_SUB_AND_BRANCH_JOINS = `
  INNER JOIN "branches" b ON b."id" = m."branch_id" AND b."gym_id" = m."gym_id" AND b."deleted_at" IS NULL
  LEFT JOIN LATERAL (
    SELECT ms."end_date", ms."status" AS "sub_status", mp."name" AS "plan_name", mp."code" AS "plan_code"
    FROM "member_subscriptions" ms
    INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = ms."gym_id" AND mp."deleted_at" IS NULL
    WHERE ms."member_id" = m."id" AND ms."gym_id" = m."gym_id" AND ms."deleted_at" IS NULL AND ms."status" <> 'CANCELLED'
    ORDER BY (CASE WHEN ms."status" = 'ACTIVE' THEN 0 WHEN ms."status" = 'PENDING' THEN 1 ELSE 2 END) ASC, ms."end_date" DESC, ms."id" DESC
    LIMIT 1
  ) sub ON true`;

/** Enriched read-only joins adding blacklist status, attendance totals, and active PT trainer. */
export const MEMBER_ENRICHED_JOINS = `
  ${MEMBER_SUB_AND_BRANCH_JOINS}
  LEFT JOIN LATERAL (
    SELECT true AS "is_blacklisted", mb."reason" AS "blacklist_reason"
    FROM "member_blacklist_entries" mb
    WHERE mb."member_id" = m."id" AND mb."gym_id" = m."gym_id" AND mb."deleted_at" IS NULL AND mb."lifted_at" IS NULL
    ORDER BY mb."created_at" DESC LIMIT 1
  ) bl ON true
  LEFT JOIN LATERAL (
    SELECT MAX(ar."check_in_at") AS "last_check_in", COUNT(*)::int AS "total_visits"
    FROM "attendance_records" ar
    WHERE ar."subject_type" = 'MEMBER' AND ar."subject_id" = m."id" AND ar."gym_id" = m."gym_id"
      AND ar."deleted_at" IS NULL AND ar."status" IN ('PRESENT', 'LATE')
  ) att ON true
  LEFT JOIN LATERAL (
    SELECT true AS "is_pt", st."full_name" AS "assigned_trainer_name"
    FROM "pt_assignments" pa
    INNER JOIN "staff" st ON st."id" = pa."trainer_staff_id" AND st."gym_id" = pa."gym_id" AND st."deleted_at" IS NULL
    WHERE pa."member_id" = m."id" AND pa."gym_id" = m."gym_id" AND pa."deleted_at" IS NULL AND pa."status" = 'ACTIVE'
    ORDER BY pa."created_at" DESC LIMIT 1
  ) pt ON true`;

/** Authoritative column projection for member list and detail views. */
export const MEMBER_SELECT_COLUMNS = `
  m."id", m."member_code", m."full_name", m."email", m."phone", m."branch_id", b."name" AS "branch_name",
  sub."plan_name", m."status", m."joined_date" AS "join_date", m."created_at", sub."end_date" AS "expiry_date",
  m."cached_due_minor", m."currency", m."gender", m."referral_source", m."photo_url",
  att."last_check_in", COALESCE(att."total_visits", 0) AS "total_visits", m."date_of_birth", m."address",
  m."blood_group", m."aadhaar_encrypted", pt."assigned_trainer_name", COALESCE(pt."is_pt", false) AS "is_pt",
  m."medical_history", m."emergency_contact_name", m."emergency_contact_phone",
  COALESCE(bl."is_blacklisted", false) AS "is_blacklisted", bl."blacklist_reason"`;

/** Validated filter input shared by list and export repository methods. */
export interface MemberFilterQueryInput {
  readonly gymId: string; readonly search?: string; readonly status?: MemberStatusFilter;
  readonly branchId?: string; readonly expiryFilter?: MemberExpiryFilter; readonly expiryFrom?: string;
  readonly expiryTo?: string; readonly gender?: MemberGenderFilter; readonly plan?: string;
  readonly bounds: TenantDateBounds;
}

/** Builds strictly parameterized WHERE SQL with mandatory `gym_id` + soft-delete guards. */
export function buildMemberWhereClause(input: MemberFilterQueryInput): { whereSql: string; params: unknown[] } {
  const params: unknown[] = [input.gymId];
  const where: string[] = ['m."gym_id" = $1::uuid', 'm."deleted_at" IS NULL'];
  if (input.search) {
    const escapedSearch = input.search.replace(/[\\%_]/g, '\\$&');
    params.push(`%${escapedSearch}%`);
    const i = params.length;
    where.push(`(m."full_name" ILIKE $${i} ESCAPE '\\' OR m."member_code" ILIKE $${i} ESCAPE '\\' OR COALESCE(m."email", '') ILIKE $${i} ESCAPE '\\' OR m."phone" ILIKE $${i} ESCAPE '\\' OR b."name" ILIKE $${i} ESCAPE '\\')`);
  }
  if (input.status && input.status !== MemberStatusFilter.ALL) {
    if (input.status === MemberStatusFilter.PENDING) {
      where.push(`(m."cached_due_minor" > 0 OR sub."sub_status" = 'PENDING')`);
    } else {
      params.push(input.status);
      where.push(`m."status" = $${params.length}::"members_status_enum"`);
    }
  }
  if (input.branchId) {
    params.push(input.branchId);
    where.push(`m."branch_id" = $${params.length}::uuid`);
  }
  if (input.gender && input.gender !== MemberGenderFilter.ALL) {
    params.push(input.gender);
    where.push(`UPPER(COALESCE(m."gender", '')) = $${params.length}`);
  }
  if (input.plan) {
    const escapedPlan = input.plan.replace(/[\\%_]/g, '\\$&');
    params.push(`%${escapedPlan}%`);
    const i = params.length;
    where.push(`(COALESCE(sub."plan_name", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(sub."plan_code", '') ILIKE $${i} ESCAPE '\\')`);
  }
  appendExpiryPredicate(input, where, params);
  return { whereSql: where.join(' AND '), params };
}

function appendExpiryPredicate(input: MemberFilterQueryInput, where: string[], params: unknown[]): void {
  const preset = input.expiryFilter ?? MemberExpiryFilter.ALL;
  if (preset === MemberExpiryFilter.THIS_WEEK) {
    params.push(input.bounds.today, input.bounds.weekEnd);
    where.push(`sub."end_date" >= $${params.length - 1}::date AND sub."end_date" <= $${params.length}::date`);
  } else if (preset === MemberExpiryFilter.THIS_MONTH) {
    params.push(input.bounds.today, input.bounds.monthEnd);
    where.push(`sub."end_date" >= $${params.length - 1}::date AND sub."end_date" <= $${params.length}::date`);
  } else if (preset === MemberExpiryFilter.NEXT_MONTH) {
    params.push(input.bounds.nextMonthStart, input.bounds.nextMonthEnd);
    where.push(`sub."end_date" >= $${params.length - 1}::date AND sub."end_date" <= $${params.length}::date`);
  } else if (preset === MemberExpiryFilter.EXPIRED) {
    params.push(input.bounds.today);
    where.push(`sub."end_date" IS NOT NULL AND sub."end_date" < $${params.length}::date`);
  } else if (preset === MemberExpiryFilter.CUSTOM || input.expiryFrom || input.expiryTo) {
    if (input.expiryFrom) { params.push(input.expiryFrom); where.push(`sub."end_date" >= $${params.length}::date`); }
    if (input.expiryTo) { params.push(input.expiryTo); where.push(`sub."end_date" <= $${params.length}::date`); }
  }
}
