/** Stable actor/tenant-scoped module-owned query keys for release notes. */
export interface SuperadminPlatformConfigurationReleaseNotesScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminPlatformConfigurationReleaseNotesScopeKey(
  scope?: SuperadminPlatformConfigurationReleaseNotesScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_QUERY_KEYS = {
  all: ['superadmin_platform_configuration', 'platform_configuration_release_notes'] as const,
  notes: ['superadmin_platform_configuration', 'platform_configuration_release_notes', 'notes'] as const,
  scopedAll: (scope?: SuperadminPlatformConfigurationReleaseNotesScope | string | null) =>
    [
      'superadmin_platform_configuration',
      'platform_configuration_release_notes',
      buildSuperadminPlatformConfigurationReleaseNotesScopeKey(scope),
    ] as const,
  scopedNotes: (scope?: SuperadminPlatformConfigurationReleaseNotesScope | string | null) =>
    [
      'superadmin_platform_configuration',
      'platform_configuration_release_notes',
      buildSuperadminPlatformConfigurationReleaseNotesScopeKey(scope),
      'notes',
    ] as const,
} as const;
