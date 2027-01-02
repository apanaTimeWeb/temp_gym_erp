// RESPONSIBILITY: Centralizes Member Dashboard routes and 1:1 paired backend endpoints (Web Frontend Rule 11).
// DATA FLOW: Consumed exclusively by member_dashboard_overview API client and local links.

export const MEMBER_DASHBOARD_OVERVIEW_ROUTES = {
  DASHBOARD: '/frontend_member/member_dashboard/dashboard_overview',
  MEMBERSHIP: '/frontend_member/member_membership/membership_overview',
  ATTENDANCE: '/frontend_member/member_attendance/attendance_history',
} as const;

export const MEMBER_DASHBOARD_OVERVIEW_API = {
  DASHBOARD: '/api/v1/member/dashboard',
  QR_CHECKIN: '/api/v1/member/attendance/qr-checkin',
} as const;
