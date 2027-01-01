// RESPONSIBILITY: Pure mappers converting raw TENANT_DB blacklist rows into masked wire DTOs (Rules 35, 39B, 95).
// FLOW: ReadRepository -> mapBlacklistRowToWire() / mapBlacklistKpiRowToWire() -> Services.

import { maskEmail } from '@/core/utils/sanitization.utils';

import { BLACKLIST_LIMITS } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import {
  formatCivilDate,
  maskBlacklistPhone,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-domain/admin-members-blacklist-management.domain';
import { BlacklistScope } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';

import type {
  BlacklistedMemberWire,
  BlacklistKpiWire,
  RawBlacklistKpiRow,
  RawBlacklistRow,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';

function toNonNegInt(raw: string | number | null | undefined): number {
  const n = Number(raw ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Maps a joined blacklist row into a wire DTO with masked contact PII. */
export function mapBlacklistRowToWire(row: RawBlacklistRow): BlacklistedMemberWire {
  const isGlobal = row.scope === BlacklistScope.GLOBAL;
  const assignedGyms = isGlobal
    ? [BLACKLIST_LIMITS.ALL_SENTINEL]
    : Array.isArray(row.assigned_branch_ids)
      ? row.assigned_branch_ids
      : [];
  const assignedGymNames = isGlobal
    ? [BLACKLIST_LIMITS.ALL_GYMS_LABEL]
    : Array.isArray(row.assigned_branch_names)
      ? row.assigned_branch_names
      : [];

  return {
    id: row.id,
    memberId: row.member_id,
    memberCode: row.member_code,
    memberName: row.member_name,
    memberPhone: maskBlacklistPhone(row.member_phone),
    memberEmail: row.member_email ? maskEmail(row.member_email) : '',
    reason: row.reason,
    blacklistedBy: row.blacklisted_by_label || 'ADMIN',
    blacklistedAt: formatCivilDate(row.created_at),
    scope: row.scope,
    assignedGyms,
    assignedGymNames,
    isActive: Boolean(row.is_active),
    liftedAt: toIsoOrNull(row.lifted_at),
    history: Array.isArray(row.history) ? row.history : [],
  };
}

/** Maps raw KPI aggregate counts into typed BlacklistKpiWire DTO. */
export function mapBlacklistKpiRowToWire(row: RawBlacklistKpiRow): BlacklistKpiWire {
  return {
    totalBlacklisted: toNonNegInt(row.total_blacklisted),
    globalBans: toNonNegInt(row.global_bans),
    gymSpecificBans: toNonNegInt(row.gym_specific_bans),
    addedThisMonth: toNonNegInt(row.added_this_month),
  };
}
