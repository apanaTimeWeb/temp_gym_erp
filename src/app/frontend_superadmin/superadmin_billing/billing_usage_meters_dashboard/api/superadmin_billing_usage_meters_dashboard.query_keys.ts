/** Canonical TanStack Query keys for the active Usage Meters read flow. */
export interface SuperadminBillingUsageMetersScope {
  tenantId?: string | null;
  userId?: string | null;
}

const resolveScopeKey = (scope?: SuperadminBillingUsageMetersScope) => ({
  tenantId: scope?.tenantId ?? 'global',
  userId: scope?.userId ?? 'anonymous',
});

export const SUPERADMIN_BILLING_USAGE_METERS_QUERY_KEYS = {
  all: ['superadmin_billing_usage_meters'] as const,
  scoped: (scope?: SuperadminBillingUsageMetersScope) =>
    ['superadmin_billing_usage_meters', resolveScopeKey(scope)] as const,
  list: (params: Readonly<Record<string, string>>) =>
    ['superadmin_billing_usage_meters', 'list', params] as const,
  scopedList: (scope: SuperadminBillingUsageMetersScope | undefined, params: Readonly<Record<string, string>>) =>
    ['superadmin_billing_usage_meters', resolveScopeKey(scope), 'list', params] as const,
} as const;
