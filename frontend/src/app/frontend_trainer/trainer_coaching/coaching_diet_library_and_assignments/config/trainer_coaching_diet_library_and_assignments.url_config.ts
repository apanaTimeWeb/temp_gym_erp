// RESPONSIBILITY: Canonical navigation and 1:1 owned API endpoint contract for coaching_diet_library_and_assignments.
// DATA FLOW: Feature navigation/API consumers -> named ROUTE/API contracts -> /trainer/trainer_library routes.

export const TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments',
} as const;

export const TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_API = {
  DIET_PLANS_BASE: '/trainer/trainer_library/diet-plans',
  ASSIGNED_MEMBERS: '/trainer/trainer_library/assigned-members',
  ASSIGN_DIET: (memberId: string) =>
    `/trainer/trainer_library/assigned-members/${encodeURIComponent(memberId)}/diet`,
  DIET_PLAN_MUTATION: (id: string) =>
    `/trainer/trainer_library/diet-plans/${encodeURIComponent(id)}`,
  REQUEST_DELETION: (id: string) =>
    `/trainer/trainer_library/diet-plans/${encodeURIComponent(id)}/request-deletion`,
} as const;
