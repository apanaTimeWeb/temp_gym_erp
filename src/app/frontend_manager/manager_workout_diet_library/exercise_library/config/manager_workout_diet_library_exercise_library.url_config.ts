// RESPONSIBILITY: Owns only Exercise Library page and exercise-resource paths.
/**
 * @description Canonical Manager exercise library URL/path registry.
 * @dependencies Only module routing/API contract consumers; no business logic.
 * @edge-case Dynamic resource paths preserve the supplied identifier/query string exactly.
 */
const MANAGER_WORKOUT_PLANS_UI_PAGE_HOME_URL = '/frontend_manager/manager_workout_diet_library/exercise_library';
const MANAGER_WORKOUT_PLANS_BACKEND_API_WORKOUT_EXERCISES_URL = (query: string) =>
  `/api/v1/manager/workouts/exercises${query ? `?${query.replace(/^\?/, '')}` : ''}`;
const MANAGER_WORKOUT_PLANS_BACKEND_API_EXERCISES_BASE_URL = '/api/v1/manager/workouts/exercises';
const MANAGER_WORKOUT_PLANS_BACKEND_API_EXERCISE_URL = (id: string) =>
  `/api/v1/manager/workouts/exercises/${encodeURIComponent(id)}`;

export const MANAGER_WORKOUT_PLANS_ROUTES = {
  UI: {
    HOME: MANAGER_WORKOUT_PLANS_UI_PAGE_HOME_URL,
  },
  PATHS: {
    ROOT_COMPATIBILITY: '/frontend_manager/manager_workout_diet_library' as const,
    LEAF: '/frontend_manager/manager_workout_diet_library/exercise_library' as const,
  },
} as const;

export const MANAGER_WORKOUT_PLANS_API = {
  WORKOUT_EXERCISES: MANAGER_WORKOUT_PLANS_BACKEND_API_WORKOUT_EXERCISES_URL,
  EXERCISES_BASE: MANAGER_WORKOUT_PLANS_BACKEND_API_EXERCISES_BASE_URL,
  EXERCISE: MANAGER_WORKOUT_PLANS_BACKEND_API_EXERCISE_URL,
} as const;
