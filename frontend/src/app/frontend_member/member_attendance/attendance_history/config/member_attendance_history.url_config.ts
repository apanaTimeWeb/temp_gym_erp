// RESPONSIBILITY: Centralizes Member Attendance routes and paired backend API endpoints (Rule 11).
export const MEMBER_ATTENDANCE_HISTORY_ROUTES = {
  ATTENDANCE: '/frontend_member/member_attendance/attendance_history',
} as const;

export const MEMBER_ATTENDANCE_HISTORY_API = {
  LIST: '/api/v1/member/attendance',
  QR_CHECKIN: '/api/v1/member/attendance/qr-checkin',
} as const;
