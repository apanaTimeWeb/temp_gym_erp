// RESPONSIBILITY: Centralized static URL and API path definitions for Trainer Coaching Workout Plans.
/** Route paths owned by or targeted from Coaching Workout Plans. */
export const TRAINER_COACHING_WORKOUT_PLANS_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_coaching/coaching_workout_plans',
  EXERCISES_NAV: '/frontend_trainer/trainer_coaching/coaching_exercise_management',
} as const;

/** Backend API endpoints owned by Coaching Workout Plans. */
export const TRAINER_COACHING_WORKOUT_PLANS_API = {
  BASE: '/trainer/workout',
  WORKOUTS: '/trainer/trainer_workout/workouts',
  WORKOUT: (id: string) => `/trainer/trainer_workout/workouts/${encodeURIComponent(id)}`,
  ASSIGN_WORKOUT: (id: string) => `/trainer/trainer_workout/workouts/${encodeURIComponent(id)}/assign`,
  ASSIGNED_MEMBERS: '/trainer/trainer_workout/assigned-members',
  EXERCISES: '/trainer/trainer_workout/exercises',
  EXERCISE: (id: string) => `/trainer/trainer_workout/exercises/${encodeURIComponent(id)}`,
} as const;
