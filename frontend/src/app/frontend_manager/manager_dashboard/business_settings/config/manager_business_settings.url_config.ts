// RESPONSIBILITY: Owns strictly the route path and API endpoint prefixes owned by business_settings.
/**
 * @description Canonical Manager business_settings URL/API registry (Rule 11 strict 1:1 ownership).
 * @dependencies Consumed only by business_settings API callers and navigation routes.
 * @edge-case Exports only MANAGER_BUSINESS_SETTINGS_ROUTES and MANAGER_BUSINESS_SETTINGS_API.
 */
const MANAGER_BUSINESS_SETTINGS_PAGES_SETTINGS_URL =
  '/frontend_manager/manager_dashboard/business_settings' as const;
const MANAGER_BUSINESS_SETTINGS_BACKEND_API_BASE_URL =
  '/api/v1/manager/settings' as const;

export const MANAGER_BUSINESS_SETTINGS_ROUTES = {
  PAGES: {
    SETTINGS: MANAGER_BUSINESS_SETTINGS_PAGES_SETTINGS_URL,
  },
  PATHS: {
    LEAF: MANAGER_BUSINESS_SETTINGS_PAGES_SETTINGS_URL,
  },
} as const;

export const MANAGER_BUSINESS_SETTINGS_API = {
  BASE: MANAGER_BUSINESS_SETTINGS_BACKEND_API_BASE_URL,
} as const;
