// RESPONSIBILITY: Canonical navigation and API endpoint contract owned only by operations_leave_requests.
/** Route paths owned by or targeted from Leave Requests. */
export const TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_operations/operations_leave_requests',
} as const;

/** Backend API endpoints owned by Leave Requests. */
export const TRAINER_OPERATIONS_LEAVE_REQUESTS_API = {
  SCHEDULE: '/api/v1/trainer/schedule',
  AVAILABILITY: '/api/v1/trainer/trainer_schedule/availability',
  LEAVES: '/api/v1/trainer/trainer_schedule/leaves',
  LEAVE: (id: string) => `/api/v1/trainer/trainer_schedule/leaves/${encodeURIComponent(id)}`,
} as const;
