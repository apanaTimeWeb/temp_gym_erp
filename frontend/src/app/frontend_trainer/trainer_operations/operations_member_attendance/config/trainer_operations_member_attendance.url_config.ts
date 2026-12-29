// RESPONSIBILITY: Canonical navigation and API endpoint contract owned only by operations_member_attendance.
/** Route paths owned by or targeted from Member Attendance. */
export const TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_operations/operations_member_attendance',
} as const;

/** Backend API endpoints owned 1:1 by Member Attendance (non-colliding with Unit 16 trainer attendance). */
export const TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API = {
  BASE: '/api/v1/trainer/trainer_member_attendance',
  STATS: '/api/v1/trainer/trainer_member_attendance/stats',
  MEMBERS_BASIC: '/api/v1/trainer/trainer_member_attendance/members-basic',
  TODAY_STATS: '/api/v1/trainer/trainer_member_attendance/today-stats',
  CHECKOUT: (id: string) => `/api/v1/trainer/trainer_member_attendance/checkout/${encodeURIComponent(id)}`,
} as const;
