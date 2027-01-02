// RESPONSIBILITY: Centralizes Member Membership routes and paired backend API endpoints (Rule 11).
export const MEMBER_MEMBERSHIP_OVERVIEW_ROUTES = {
  MEMBERSHIP: '/frontend_member/member_membership/membership_overview',
} as const;

export const MEMBER_MEMBERSHIP_OVERVIEW_API = {
  LIST: '/api/v1/member/membership',
} as const;
