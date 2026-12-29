// trainer_coaching_progress_comparison.url_config.ts
// RESPONSIBILITY: Canonical navigation and 1:1 owned API endpoint contract for coaching_progress_comparison.
// DATA FLOW: feature navigation/API consumers -> typed ROUTES and /api/v1/trainer/trainer_progress_comparison constants.

export const TRAINER_COACHING_PROGRESS_COMPARISON_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_coaching/coaching_progress_comparison',
} as const;

export const TRAINER_COACHING_PROGRESS_COMPARISON_API = {
  MEMBERS: '/api/v1/trainer/trainer_progress_comparison/members',
  SNAPSHOTS: '/api/v1/trainer/trainer_progress_comparison/snapshots',
} as const;
