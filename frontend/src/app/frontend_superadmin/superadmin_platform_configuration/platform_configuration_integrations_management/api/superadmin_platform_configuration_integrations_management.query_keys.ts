/**
 * @description Canonical actor/tenant-scoped TanStack Query key registry for Superadmin Integrations.
 * @invariant Query identity isolates cache across session/tenant switches and preserves resource identity.
 */
export interface SuperadminPlatformConfigurationIntegrationsScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminPlatformConfigurationIntegrationsScopeKey(
  scope?: SuperadminPlatformConfigurationIntegrationsScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS = {
  all: ['superadmin_platform_configuration_integrations', 'integrations'] as const,
  overview: ['superadmin_platform_configuration_integrations', 'integrations', 'overview'] as const,
  scopedOverview: (scope?: SuperadminPlatformConfigurationIntegrationsScope | string | null) =>
    [
      'superadmin_platform_configuration_integrations',
      buildSuperadminPlatformConfigurationIntegrationsScopeKey(scope),
      'integrations',
      'overview',
    ] as const,
} as const;
