/**
 * Canonical module-owned URL configuration.
 * Each route/endpoint group has a descriptive, module-prefixed export.
 * Cross-leaf imports are forbidden, including sibling URL-config imports. Role navigation owns its separate public destination registry and duplicates only verified navigation href values; feature route/API contracts remain leaf-local.
 */

export const SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MANAGEMENT_ROUTES = {
      MAIN: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management',
    } as const;

export const SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MANAGEMENT_API = {
      BASE: '/api/v1/superadmin/integrations',
      GENERATE_API_KEY: '/api/v1/superadmin/integrations/keys',
    } as const;


