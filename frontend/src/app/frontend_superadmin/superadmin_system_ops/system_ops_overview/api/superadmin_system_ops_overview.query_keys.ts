/**
 * @description Canonical actor/tenant-scoped TanStack Query key registry for the Superadmin System Ops overview feature.
 * @invariant System Ops summary state has one stable scoped cache identity and cannot collide with nested resources or other sessions.
 */
export interface SuperadminSystemOpsOverviewScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminSystemOpsOverviewScopeKey(
  scope?: SuperadminSystemOpsOverviewScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_SYSTEM_OPS_OVERVIEW_QUERY_KEYS = {
  all: ['superadmin_system_ops', 'system-ops'] as const,
  summary: ['superadmin_system_ops', 'system-ops', 'summary'] as const,
  scopedAll: (scope?: SuperadminSystemOpsOverviewScope | string | null) =>
    [
      'superadmin_system_ops',
      'system-ops',
      buildSuperadminSystemOpsOverviewScopeKey(scope),
    ] as const,
  scopedSummary: (scope?: SuperadminSystemOpsOverviewScope | string | null) =>
    [
      'superadmin_system_ops',
      'system-ops',
      buildSuperadminSystemOpsOverviewScopeKey(scope),
      'summary',
    ] as const,
} as const;
