// RESPONSIBILITY: Centralizes cache config, events, limits, error codes, and safe messages for profile-overview.
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

export const ADMIN_PROFILE_CACHE_CONFIG = {
  NAMESPACE: 'admin_profile_overview',
  TTL_SECONDS: 60,
} as const;

export const ADMIN_PROFILE_EVENTS = {
  UPDATED: 'ADMIN.PROFILE.UPDATED',
  PASSWORD_UPDATED: 'ADMIN.PROFILE.PASSWORD_UPDATED',
} as const;

export const ADMIN_PROFILE_PHONE_PATTERN = /^[+0-9()\s.-]+$/;

export const ADMIN_PROFILE_ERROR_CODES = {
  UNAUTHENTICATED: 'ADMIN_PROFILE.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'ADMIN_PROFILE.ACCOUNT.NOT_FOUND',
  INVALID_PHONE: 'ADMIN_PROFILE.PHONE.INVALID',
  INVALID_PASSWORD: 'ADMIN_PROFILE.PASSWORD.INVALID',
  PASSWORD_MISMATCH: 'ADMIN_PROFILE.PASSWORD.MISMATCH',
  PASSWORD_UNCHANGED: 'ADMIN_PROFILE.PASSWORD.UNCHANGED',
  OPERATION_FAILED: 'ADMIN_PROFILE.OPERATION.FAILED',
} as const;

export const ADMIN_PROFILE_MESSAGES = {
  FETCH_OK: 'Profile fetched successfully.',
  UPDATE_OK: 'Profile updated successfully.',
  PASSWORD_UPDATED_OK: 'Password updated successfully. Other active sessions have been signed out.',
  ERR_UNAUTHENTICATED: 'Authentication required to access admin profile.',
  ERR_NOT_FOUND: 'Admin account not found for this gym.',
  ERR_INVALID_PHONE: 'Enter a valid phone number containing 7 to 15 digits.',
  ERR_INVALID_PASSWORD: 'Current password is incorrect.',
  ERR_PASSWORD_MISMATCH: 'New password and confirm password must match.',
  ERR_PASSWORD_UNCHANGED: 'New password must be different from your current password.',
  ERR_OPERATION_FAILED: 'Unable to process profile request at this time.',
} as const;
