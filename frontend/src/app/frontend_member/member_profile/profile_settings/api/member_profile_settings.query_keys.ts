// RESPONSIBILITY: Tenant- & user-scoped TanStack Query v5 key factory for member_profile_settings.
import type { MemberProfileQueryTenantScope } from '@/app/frontend_member/member_profile/profile_settings/types/member_profile_settings.types';

export const MEMBER_PROFILE_SETTINGS_QUERY_KEYS = {
  scopedAll: (scope: MemberProfileQueryTenantScope = {}) =>
    [
      'member',
      'profile_settings',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  detail: (scope: MemberProfileQueryTenantScope = {}) =>
    [...MEMBER_PROFILE_SETTINGS_QUERY_KEYS.scopedAll(scope), 'detail'] as const,
} as const;
