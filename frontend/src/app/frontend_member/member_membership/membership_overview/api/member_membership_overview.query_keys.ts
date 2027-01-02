// RESPONSIBILITY: Tenant- & user-scoped TanStack Query v5 key factory for member_membership_overview.
import type { MemberMembershipQueryTenantScope } from '@/app/frontend_member/member_membership/membership_overview/types/member_membership_overview.types';

export const MEMBER_MEMBERSHIP_OVERVIEW_QUERY_KEYS = {
  scopedAll: (scope: MemberMembershipQueryTenantScope = {}) =>
    [
      'member',
      'membership_overview',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  list: (scope: MemberMembershipQueryTenantScope = {}) =>
    [...MEMBER_MEMBERSHIP_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'list'] as const,
} as const;
