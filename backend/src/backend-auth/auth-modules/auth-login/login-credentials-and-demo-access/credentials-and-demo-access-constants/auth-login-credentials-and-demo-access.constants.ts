// RESPONSIBILITY: Local constants, password policy, event names, and error codes for auth-login (Rules 5, 0A.2 #7, 52, 64).
// FLOW: Login DTO/Service/Exception/Repo -> local constants -> zero sibling imports.

/** Minimum password length matching frontend AuthSessionConstants.PASSWORD_MIN_LENGTH (Rule 3). */
export const AUTH_LOGIN_PASSWORD_MIN_LENGTH = 6;

/** Local domain event constants aggregated into src/core/event-registry.constants.ts (Rule 0A.2 #7). */
export const AUTH_LOGIN_EVENTS = {
  SESSION_CREATED: 'AUTH.SESSION.CREATED',
  ACCOUNT_LOCKED: 'AUTH.ACCOUNT.LOCKED',
} as const;

/** Local error codes matching frontend AuthErrorConstants.CODE 1:1 (Rule 64). */
export const AUTH_LOGIN_ERROR_CODES = {
  INVALID_CREDENTIALS: 'AUTH.LOGIN.BACKEND_REJECTED',
  ACCOUNT_LOCKED: 'AUTH.ACCOUNT.LOCKED',
  ACCOUNT_INACTIVE: 'AUTH.LOGIN.ACCOUNT_INACTIVE',
  MFA_REQUIRED: 'AUTH.LOGIN.MFA_REQUIRED',
} as const;

/** Translation keys backed by credentials-and-demo-access-locales/{en,hi} (Rule 107). */
export const AUTH_LOGIN_I18N_KEYS = {
  INVALID_CREDENTIALS: 'errors.auth_login.invalidCredentials',
  ACCOUNT_LOCKED: 'errors.auth_login.accountLocked',
  ACCOUNT_INACTIVE: 'errors.auth_login.accountInactive',
  MFA_REQUIRED: 'errors.auth_login.mfaRequired',
  SUCCESS: 'messages.auth_login.success',
} as const;
