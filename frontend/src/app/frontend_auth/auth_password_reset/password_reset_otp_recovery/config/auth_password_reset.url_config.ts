// RESPONSIBILITY: Centralizes password reset routes and paired backend API endpoints (Web Frontend Rule 11).
// DATA FLOW: Consumed exclusively by auth_password_reset API client and navigation links.

export const AUTH_PASSWORD_RESET_ROUTES = {
  HOME: '/frontend_auth/auth_password_reset/password_reset_otp_recovery',
  LOGIN: '/frontend_auth/auth_login',
} as const;

export const AUTH_PASSWORD_RESET_API = {
  REQUEST: '/api/v1/auth/password-reset/request',
  VERIFY: '/api/v1/auth/password-reset/verify',
  CONFIRM: '/api/v1/auth/password-reset/confirm',
} as const;
