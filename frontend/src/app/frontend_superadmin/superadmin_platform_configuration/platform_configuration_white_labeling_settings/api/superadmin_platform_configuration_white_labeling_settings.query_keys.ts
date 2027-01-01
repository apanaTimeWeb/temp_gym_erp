/** Stable actor/tenant-scoped module-owned query keys with normalized search identity. */
import { normalizeWhiteLabelSearch } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/constants/superadmin_platform_configuration_white_labeling_settings.constants';
import type { SuperadminPlatformConfigurationWhiteLabelingStatusFilter } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/constants/superadmin_platform_configuration_white_labeling_settings.constants';

export interface SuperadminPlatformConfigurationWhiteLabelingScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminPlatformConfigurationWhiteLabelingScopeKey(
  scope?: SuperadminPlatformConfigurationWhiteLabelingScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_QUERY_KEYS = {
  all: ['superadmin_platform_configuration_white_labeling'] as const,
  domains: (params: { search: string; status: SuperadminPlatformConfigurationWhiteLabelingStatusFilter }) => [
    'superadmin_platform_configuration_white_labeling', 'domains',
    { search: normalizeWhiteLabelSearch(params.search), status: params.status },
  ] as const,
  scopedAll: (scope?: SuperadminPlatformConfigurationWhiteLabelingScope | string | null) =>
    [
      'superadmin_platform_configuration_white_labeling',
      buildSuperadminPlatformConfigurationWhiteLabelingScopeKey(scope),
    ] as const,
  scopedDomains: (
    scope: SuperadminPlatformConfigurationWhiteLabelingScope | string | null | undefined,
    params: { search: string; status: SuperadminPlatformConfigurationWhiteLabelingStatusFilter },
  ) =>
    [
      'superadmin_platform_configuration_white_labeling',
      buildSuperadminPlatformConfigurationWhiteLabelingScopeKey(scope),
      'domains',
      { search: normalizeWhiteLabelSearch(params.search), status: params.status },
    ] as const,
} as const;
