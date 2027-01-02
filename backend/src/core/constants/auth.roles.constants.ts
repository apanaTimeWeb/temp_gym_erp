// RESPONSIBILITY: Single source of truth for ERP role enum, cookie names, token TTLs, and active launch languages (Rules 52, 83, 107).
// FLOW: Guards, serializers, auth sub-modules, and core stubs -> UserRole & AUTH_SESSION_CONSTANTS.

/**
 * Canonical backend ERP role enum — exact 1:1 parity with frontend AuthRoleConstants
 * and frontend/src/lib/session_identity.ts SESSION_ROLES.
 * AI Notes: Never pass raw role strings like 'admin' to @Roles() (Rule 83).
 */
export enum UserRole {
  SUPERADMIN = 'SUPERADMIN',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  TRAINER = 'TRAINER',
  MEMBER = 'MEMBER',
}

/**
 * Supported HTTP cookie names issued by frontend_auth / backend-auth (Rule 52).
 * All token cookies MUST be HttpOnly, SameSite=Strict (or configured policy), and Secure in production.
 */
export const AUTH_SESSION_COOKIES = {
  ACCESS_TOKEN: 'gymsmart_token',
  REFRESH_TOKEN: 'gymsmart_refresh_token',
  USER: 'gymsmart_user',
  GHOST_ORIGINAL_ACCESS_TOKEN: 'gymsmart_ghost_original_access_token',
  GHOST_ORIGINAL_REFRESH_TOKEN: 'gymsmart_ghost_original_refresh_token',
  GHOST_ORIGINAL_USER: 'gymsmart_ghost_original_user',
} as const;

/**
 * Canonical session lifetime constants matching frontend AuthSessionConstants.MAX_AGE_SECONDS.
 */
export const AUTH_SESSION_TTL_SECONDS = {
  ACCESS_TOKEN: 15 * 60,
  REFRESH_TOKEN: 7 * 24 * 60 * 60,
} as const;

/**
 * Launch-active localization languages (Rule 107 ACTIVE_LANGUAGES).
 * Only generate locale bundles for these languages unless explicitly expanded.
 */
export const ACTIVE_LANGUAGES = ['en', 'hi'] as const;

/** Active language union derived from ACTIVE_LANGUAGES. */
export type ActiveLanguage = (typeof ACTIVE_LANGUAGES)[number];

/**
 * Default fallback language when Accept-Language header is absent or unsupported.
 */
export const DEFAULT_LANGUAGE: ActiveLanguage = 'en';

/**
 * Canonical database target classifications (Rule 39 & Rule 39A).
 */
export enum DatabaseTarget {
  MASTER_DB = 'MASTER_DB',
  TENANT_DB = 'TENANT_DB',
}

/**
 * Standard tenant database provisioning state machine states (Rule 39).
 */
export enum TenantDbLifecycleStatus {
  REQUESTED = 'REQUESTED',
  PROVISIONING = 'PROVISIONING',
  MIGRATING = 'MIGRATING',
  VERIFYING = 'VERIFYING',
  ACTIVE = 'ACTIVE',
  PROVISIONING_FAILED = 'PROVISIONING_FAILED',
  MIGRATION_FAILED = 'MIGRATION_FAILED',
  SUSPENDED = 'SUSPENDED',
  DELETION_PENDING = 'DELETION_PENDING',
}
