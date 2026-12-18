// RESPONSIBILITY: Canonical navigation and API endpoint contract owned only by operations_weekly_availability.
/** Route paths owned by or targeted from Weekly Availability. */
export const TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_operations/operations_weekly_availability',
} as const;

/** Backend API endpoints owned strictly 1-to-1 by Weekly Availability. */
export const TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_API = {
  SCHEDULE: '/trainer/schedule',
  AVAILABILITY: '/trainer/trainer_schedule/availability',
} as const;
