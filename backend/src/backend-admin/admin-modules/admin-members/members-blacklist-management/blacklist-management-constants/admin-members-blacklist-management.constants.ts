// RESPONSIBILITY: Centralizes limits, cache config, sort allowlist, events, and error codes for members-blacklist-management (Rules 44, 50, 70, 95, 106).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { BlacklistScope } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';

/** Canonical query filter scope including ALL sentinel. */
export enum BlacklistScopeFilter {
  ALL = 'ALL',
  GLOBAL = 'GLOBAL',
  SPECIFIC = 'SPECIFIC',
}

/** Allowlisted sortable columns for blacklist SQL queries (Rule 70 SQLi prevention). */
export const BLACKLIST_SORT_COLUMN_MAP = {
  memberName: 'm."full_name"',
  reason: 'mb."reason"',
  scope: 'mb."scope"',
  blacklistedBy: 'COALESCE(mb."blacklisted_by_label", \'\')',
  blacklistedAt: 'mb."created_at"',
  isActive: 'mb."is_active"',
} as const;

export type BlacklistSortKey = keyof typeof BLACKLIST_SORT_COLUMN_MAP;
export type BlacklistSortDirection = 'asc' | 'desc';

/** Query bounds and domain defaults. */
export const BLACKLIST_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  MAX_SEARCH_LENGTH: 120,
  MIN_REASON_LENGTH: 10,
  MAX_REASON_LENGTH: 300,
  MAX_ASSIGNED_BRANCHES: 50,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  ALL_SENTINEL: 'all',
  ALL_GYMS_LABEL: 'All Gyms',
} as const;

/** Re-exported scope literal helpers keeping constants centralized. */
export const BLACKLIST_SCOPES = BlacklistScope;

/** Scoped Redis cache settings (invalidated strictly onAfterCommit — Rule 106). */
export const BLACKLIST_CACHE_CONFIG = {
  NAMESPACE: 'admin-members-blacklist',
  LIST_PREFIX: 'list',
  KPI_PREFIX: 'kpis',
  TTL_SECONDS: 60,
} as const;

export const BLACKLIST_AUDIT_ENTITY = 'member_blacklist_entries';

/** Authoritative local event constants mirrored into host EVENT_REGISTRY.ADMIN (Rule 50). */
export const BLACKLIST_EVENTS = {
  ADDED: 'MEMBERS.BLACKLIST.ADDED',
  REMOVED: 'MEMBERS.BLACKLIST.REMOVED',
  TOGGLED: 'MEMBERS.BLACKLIST.TOGGLED',
  PROPAGATED: 'MEMBERS.BLACKLIST.PROPAGATED',
} as const;

export const BLACKLIST_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

/** Stable machine-readable error codes (never translated). */
export const BLACKLIST_ERROR_CODES = {
  UNAUTHENTICATED: 'BLACKLIST.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'BLACKLIST.ID.INVALID',
  INVALID_MEMBER_ID: 'BLACKLIST.MEMBER_ID.INVALID',
  INVALID_BRANCH_ID: 'BLACKLIST.BRANCH_ID.INVALID',
  INVALID_SCOPE_BRANCHES: 'BLACKLIST.SCOPE.INVALID_BRANCHES',
  INVALID_REASON: 'BLACKLIST.REASON.INVALID',
  NOT_FOUND: 'BLACKLIST.ENTRY.NOT_FOUND',
  MEMBER_NOT_FOUND: 'BLACKLIST.MEMBER.NOT_FOUND',
  BRANCH_NOT_FOUND: 'BLACKLIST.BRANCH.NOT_FOUND',
  ALREADY_BLACKLISTED: 'BLACKLIST.ENTRY.ALREADY_EXISTS',
  QUERY_FAILED: 'BLACKLIST.QUERY.FAILED',
  MUTATION_FAILED: 'BLACKLIST.MUTATION.FAILED',
} as const;

/** Public safe fallback messages (zero raw exception/SQL leaks). */
export const BLACKLIST_MESSAGES = {
  LIST_LOADED: 'Blacklist entries loaded successfully.',
  KPIS_LOADED: 'Blacklist KPIs loaded successfully.',
  ADDED: 'Member added to blacklist.',
  REMOVED: 'Member removed from blacklist.',
  TOGGLED: 'Blacklist status updated.',
  PROPAGATED: 'Blacklist propagated to all branches.',
  ERR_UNAUTHENTICATED: 'Authentication required to manage member blacklist.',
  ERR_INVALID_ID: 'Blacklist entry identifier must be a valid UUID.',
  ERR_INVALID_MEMBER_ID: 'Member identifier must be a valid UUID.',
  ERR_INVALID_BRANCH_ID: 'Branch identifier must be a valid UUID.',
  ERR_INVALID_SCOPE_BRANCHES:
    'GLOBAL scope requires ["all"]; SPECIFIC scope requires one or more branch UUIDs without "all".',
  ERR_INVALID_REASON: 'Blacklist reason must contain at least 10 valid characters.',
  ERR_NOT_FOUND: 'Blacklist entry was not found for this gym.',
  ERR_MEMBER_NOT_FOUND: 'Member was not found for this gym.',
  ERR_BRANCH_NOT_FOUND: 'One or more assigned branches were not found for this gym.',
  ERR_ALREADY_BLACKLISTED: 'Member already has an active blacklist entry in this gym.',
  ERR_QUERY_FAILED: 'Unable to load blacklist records at this time.',
  ERR_MUTATION_FAILED: 'Unable to update blacklist entry at this time.',
} as const;
