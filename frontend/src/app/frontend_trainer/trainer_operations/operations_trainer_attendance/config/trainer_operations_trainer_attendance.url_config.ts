// RESPONSIBILITY: Canonical navigation and API endpoint contract owned only by operations_trainer_attendance.
/** Route paths owned by or targeted from Trainer Attendance. */
export const TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_operations/operations_trainer_attendance',
} as const;

/** Backend API endpoints owned 1:1 by Trainer Attendance. */
export const TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API = {
  BASE: '/api/v1/trainer/attendance',
  STATS: '/api/v1/trainer/trainer_attendance/stats',
  MEMBERS_BASIC: '/api/v1/trainer/trainer_attendance/members-basic',
  TODAY_STATS: '/api/v1/trainer/trainer_attendance/today-stats',
  CHECKOUT: (id: string) => `/api/v1/trainer/trainer_attendance/checkout/${encodeURIComponent(id)}`,
} as const;
