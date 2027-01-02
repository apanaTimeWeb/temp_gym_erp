// RESPONSIBILITY: Centralizes Member Bookings routes and paired backend API endpoints (Rule 11).
export const MEMBER_BOOKINGS_OVERVIEW_ROUTES = {
  BOOKINGS: '/frontend_member/member_bookings/bookings_overview',
} as const;

export const MEMBER_BOOKINGS_OVERVIEW_API = {
  LIST: '/api/v1/member/bookings',
} as const;
