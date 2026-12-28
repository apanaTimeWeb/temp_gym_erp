const SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API_BASE = '/api/v1/superadmin/release-notes';

/** Feature-owned navigation and frozen wire endpoints. Only these two contracts are exported. */
export const SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes',
  LEGACY: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management',
} as const;

export const SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API = {
  BASE: SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API_BASE,
  NOTE: (id: string) => `${SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API_BASE}/${encodeURIComponent(id)}`,
} as const;
