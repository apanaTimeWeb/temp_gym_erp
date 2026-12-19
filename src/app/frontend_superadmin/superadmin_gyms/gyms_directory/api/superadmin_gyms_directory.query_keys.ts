/**
 * @description Canonical TanStack Query keys for Superadmin Gyms, including session scope, list filters, and resource identity.
 * @invariant Different tenants, users, gym IDs, and list parameter sets never share cache entries.
 */
export interface SuperadminGymsDirectoryScope {
  tenantId?: string;
  userId?: string;
}

export const SUPERADMIN_GYMS_QUERY_KEYS = {
  all: ['superadmin_gyms'] as const,
  list: (queryParams: Readonly<Record<string, string>>) => ['superadmin_gyms', 'list', queryParams] as const,
  detail: (gymId: string) => ['superadmin_gyms', 'detail', gymId] as const,
  businessControls: ['superadmin_gyms', 'business-controls'] as const,
  subscriptionPlans: ['superadmin_gyms', 'subscription-plans'] as const,
  detailBusinessOverview: (gymId: string) => ['superadmin_gyms', 'detail-business-overview', gymId] as const,
  scopedList: (scope: SuperadminGymsDirectoryScope, queryParams: Readonly<Record<string, string>>) =>
    ['superadmin_gyms', scope.tenantId ?? 'platform', scope.userId ?? 'self', 'list', queryParams] as const,
  scopedDetail: (scope: SuperadminGymsDirectoryScope, gymId: string) =>
    ['superadmin_gyms', scope.tenantId ?? 'platform', scope.userId ?? 'self', 'detail', gymId] as const,
  scopedSubscriptionPlans: (scope: SuperadminGymsDirectoryScope) =>
    ['superadmin_gyms', scope.tenantId ?? 'platform', scope.userId ?? 'self', 'subscription-plans'] as const,
} as const;
