// RESPONSIBILITY: Tenant- & user-scoped TanStack Query v5 key factory for member_payments_history.
import type { MemberPaymentsQueryTenantScope } from '@/app/frontend_member/member_payments/payments_history/types/member_payments_history.types';

export const MEMBER_PAYMENTS_HISTORY_QUERY_KEYS = {
  scopedAll: (scope: MemberPaymentsQueryTenantScope = {}) =>
    [
      'member',
      'payments_history',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  list: (scope: MemberPaymentsQueryTenantScope = {}) =>
    [...MEMBER_PAYMENTS_HISTORY_QUERY_KEYS.scopedAll(scope), 'list'] as const,
} as const;
