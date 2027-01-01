// RESPONSIBILITY: Canonical navigation and 1:1 owned API endpoint contract for coaching_individual_progress.
// DATA FLOW: Feature navigation/API consumers -> named ROUTE/API contracts -> /api/v1/trainer/trainer_progress_tracking routes.

export const TRAINER_COACHING_INDIVIDUAL_PROGRESS_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_coaching/coaching_individual_progress',
} as const;

export const TRAINER_COACHING_INDIVIDUAL_PROGRESS_API = {
  MEMBERS: '/api/v1/trainer/trainer_progress_tracking/members',
  ENTRIES: (memberId: string) =>
    `/api/v1/trainer/trainer_progress_tracking/${encodeURIComponent(memberId)}/entries`,
  ENTRY_DETAIL: (memberId: string, entryId: string) =>
    `/api/v1/trainer/trainer_progress_tracking/${encodeURIComponent(memberId)}/entries/${encodeURIComponent(entryId)}`,
  SUMMARY: (memberId: string) =>
    `/api/v1/trainer/trainer_progress_tracking/${encodeURIComponent(memberId)}/summary`,
} as const;
