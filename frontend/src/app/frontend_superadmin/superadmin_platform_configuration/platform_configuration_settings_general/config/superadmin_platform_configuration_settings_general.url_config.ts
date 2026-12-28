/** Canonical URL contracts for the autonomous Superadmin Settings General sub-module. */
export const SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GENERAL_ROUTES = { MAIN: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general' } as const;

export const SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GENERAL_API = {
  BASE: '/api/v1/superadmin/settings',
  UPDATE: (id: string) => `/api/v1/superadmin/settings/${encodeURIComponent(id)}`,
  UPDATE_PATTERN: '/api/v1/superadmin/settings/:id',
  /** Retained as documented source metadata; not wired without a confirmed consuming contract. */
  GOVERNANCE: { BACKEND_API: { BASE: '/api/v1/superadmin/settings/governance' } },
} as const;

