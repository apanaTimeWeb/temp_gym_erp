// RESPONSIBILITY: Canonical navigation and 1:1 owned API endpoint contract for coaching_exercise_management.
// DATA FLOW: Feature navigation/API consumers -> named ROUTE/API contracts -> /api/v1/trainer/trainer_workout/exercises routes.

export const TRAINER_COACHING_EXERCISE_MANAGEMENT_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_coaching/coaching_exercise_management',
  PLANS: '/frontend_trainer/trainer_coaching/coaching_workout_plans',
} as const;

export const TRAINER_COACHING_EXERCISE_MANAGEMENT_API = {
  EXERCISES: '/api/v1/trainer/trainer_workout/exercises',
  EXERCISE: (id: string) => `/api/v1/trainer/trainer_workout/exercises/${encodeURIComponent(id)}`,
} as const;
