// RESPONSIBILITY: Owns every route path used by the Manager workout plan management module.
/**
 * @description Canonical Manager workout plan URL/path registry. Declares ONLY routes and backend endpoints directly owned by workout_plan_management.
 * @dependencies Only module routing/API contract consumers; no business logic.
 * @edge-case Dynamic resource paths encode supplied identifiers cleanly.
 */
const MANAGER_WORKOUT_PLANS_UI_PAGE_HOME_URL = '/frontend_manager/manager_workout_diet_library/workout_plan_management';
const MANAGER_WORKOUT_PLANS_BACKEND_API_BASE_URL = '/api/v1/manager/workouts';
const MANAGER_WORKOUT_PLANS_BACKEND_API_WORKOUTS_BASE_URL = '/api/v1/manager/workouts';
const MANAGER_WORKOUT_PLANS_BACKEND_API_WORKOUT_URL = (id: string) =>
  `/api/v1/manager/workouts/${encodeURIComponent(id)}`;

export const MANAGER_WORKOUT_PLANS_ROUTES = {
  UI: {
    HOME: MANAGER_WORKOUT_PLANS_UI_PAGE_HOME_URL,
  },
  PATHS: {
    ROOT_COMPATIBILITY: '/frontend_manager/manager_workout_diet_library' as const,
    LEAF: '/frontend_manager/manager_workout_diet_library/workout_plan_management' as const,
  },
} as const;

export const MANAGER_WORKOUT_PLANS_API = {
  BASE: MANAGER_WORKOUT_PLANS_BACKEND_API_BASE_URL,
  WORKOUTS_BASE: MANAGER_WORKOUT_PLANS_BACKEND_API_WORKOUTS_BASE_URL,
  WORKOUT: MANAGER_WORKOUT_PLANS_BACKEND_API_WORKOUT_URL,
} as const;
