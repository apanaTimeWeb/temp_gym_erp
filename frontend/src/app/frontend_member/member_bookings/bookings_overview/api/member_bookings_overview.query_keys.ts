// RESPONSIBILITY: Tenant- & user-scoped TanStack Query v5 key factory for member_bookings_overview.
import type { MemberBookingsQueryTenantScope } from '@/app/frontend_member/member_bookings/bookings_overview/types/member_bookings_overview.types';

export const MEMBER_BOOKINGS_OVERVIEW_QUERY_KEYS = {
  scopedAll: (scope: MemberBookingsQueryTenantScope = {}) =>
    [
      'member',
      'bookings_overview',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  list: (scope: MemberBookingsQueryTenantScope = {}) =>
    [...MEMBER_BOOKINGS_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'list'] as const,
} as const;
