// RESPONSIBILITY: Centralizes Member Profile routes and paired backend API endpoints (Rule 11).
export const MEMBER_PROFILE_SETTINGS_ROUTES = {
  PROFILE: '/frontend_member/member_profile/profile_settings',
} as const;

export const MEMBER_PROFILE_SETTINGS_API = {
  PROFILE: '/api/v1/member/profile',
} as const;
