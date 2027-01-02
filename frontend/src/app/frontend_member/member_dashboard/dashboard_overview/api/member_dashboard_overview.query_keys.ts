// RESPONSIBILITY: Tenant- & user-scoped TanStack Query v5 key factory preventing cross-session data leaks (Rule 18).
// DATA FLOW: Verified session scope -> deterministic query keys for reads & invalidations.

import type { MemberDashboardQueryTenantScope } from '@/app/frontend_member/member_dashboard/dashboard_overview/types/member_dashboard_overview.types';

export const MEMBER_DASHBOARD_OVERVIEW_QUERY_KEYS = {
  scopedAll: (scope: MemberDashboardQueryTenantScope = {}) =>
    [
      'member',
      'dashboard_overview',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  summary: (scope: MemberDashboardQueryTenantScope = {}) =>
    [...MEMBER_DASHBOARD_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'summary'] as const,
} as const;
