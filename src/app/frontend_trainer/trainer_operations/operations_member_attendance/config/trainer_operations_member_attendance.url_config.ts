// RESPONSIBILITY: Canonical navigation and API endpoint contract owned only by operations_member_attendance.
/** Route paths owned by or targeted from Member Attendance. */
export const TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_operations/operations_member_attendance',
} as const;

/** Backend API endpoints owned by Member Attendance. */
export const TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API = {
  BASE: '/trainer/attendance',
  STATS: '/trainer/trainer_attendance/stats',
  MEMBERS_BASIC: '/trainer/trainer_attendance/members-basic',
  TODAY_STATS: '/trainer/trainer_attendance/today-stats',
  CHECKOUT: (id: string) => `/trainer/trainer_attendance/checkout/${encodeURIComponent(id)}`,
} as const;
