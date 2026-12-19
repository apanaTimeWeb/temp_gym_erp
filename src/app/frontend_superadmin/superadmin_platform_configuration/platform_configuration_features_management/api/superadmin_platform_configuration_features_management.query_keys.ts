/**
 * @description Canonical actor/tenant-scoped TanStack Query key registry for Superadmin Features.
 * @invariant Query identity isolates cache across session/tenant switches and preserves resource identity.
 */
export interface SuperadminPlatformConfigurationFeaturesScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminPlatformConfigurationFeaturesScopeKey(
  scope?: SuperadminPlatformConfigurationFeaturesScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS = {
  all: ['superadmin_platform_configuration_features', 'features'] as const,
  history: (flagId: string) => ['superadmin_platform_configuration_features', 'features', 'history', flagId] as const,
  tenants: ['superadmin_platform_configuration_features', 'features', 'tenants'] as const,
  rolloutInsights: ['superadmin_platform_configuration_features', 'features_rollout_insights'] as const,
  scopedAll: (scope?: SuperadminPlatformConfigurationFeaturesScope | string | null) =>
    [
      'superadmin_platform_configuration_features',
      buildSuperadminPlatformConfigurationFeaturesScopeKey(scope),
      'features',
    ] as const,
  scopedHistory: (scope: SuperadminPlatformConfigurationFeaturesScope | string | null | undefined, flagId: string) =>
    [
      'superadmin_platform_configuration_features',
      buildSuperadminPlatformConfigurationFeaturesScopeKey(scope),
      'features',
      'history',
      flagId,
    ] as const,
  scopedTenants: (scope?: SuperadminPlatformConfigurationFeaturesScope | string | null) =>
    [
      'superadmin_platform_configuration_features',
      buildSuperadminPlatformConfigurationFeaturesScopeKey(scope),
      'features',
      'tenants',
    ] as const,
  scopedRolloutInsights: (scope?: SuperadminPlatformConfigurationFeaturesScope | string | null) =>
    [
      'superadmin_platform_configuration_features',
      buildSuperadminPlatformConfigurationFeaturesScopeKey(scope),
      'features_rollout_insights',
    ] as const,
} as const;
