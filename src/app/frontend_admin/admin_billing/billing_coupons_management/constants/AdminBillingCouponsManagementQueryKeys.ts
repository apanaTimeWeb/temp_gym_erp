// RESPONSIBILITY: Centralizes TanStack Query cache keys for Admin Coupons with explicit tenant isolation.
// DATA FLOW: feature hook → ADMIN_COUPONS_QUERY_KEYS → TanStack Query cache / invalidation.

import type { AdminCouponsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_coupons_management/types/AdminBillingCouponsManagementTypes';

export const ADMIN_COUPONS_QUERY_KEYS = {
  all: ['admin', 'coupons'] as const,
  lists: (scope?: AdminCouponsQueryTenantScope) => [...ADMIN_COUPONS_QUERY_KEYS.all, 'list', scope ?? {}] as const,
  list: (scope: AdminCouponsQueryTenantScope, filters: readonly unknown[]) => [...ADMIN_COUPONS_QUERY_KEYS.lists(scope), ...filters] as const,
  kpis: (scope?: AdminCouponsQueryTenantScope) => [...ADMIN_COUPONS_QUERY_KEYS.all, 'kpis', scope ?? {}] as const,
  branchReferences: (scope?: AdminCouponsQueryTenantScope) => [...ADMIN_COUPONS_QUERY_KEYS.all, 'branch-references', scope ?? {}] as const,
  details: () => [...ADMIN_COUPONS_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_COUPONS_QUERY_KEYS.details(), id] as const,
  key: (...parts: readonly unknown[]) => [...ADMIN_COUPONS_QUERY_KEYS.all, ...parts] as const,
} as const;
