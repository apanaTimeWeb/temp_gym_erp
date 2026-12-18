// trainer_coaching_progress_comparison.url_config.ts
// RESPONSIBILITY: Canonical navigation and API endpoint contract owned only by coaching_progress_comparison.
// DATA FLOW: feature navigation/API consumers -> typed ROUTES and API constants.

export const TRAINER_COACHING_PROGRESS_COMPARISON_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_coaching/coaching_progress_comparison',
} as const;

export const TRAINER_COACHING_PROGRESS_COMPARISON_API = {
  MEMBERS: '/trainer/trainer_progress_tracking/members',
  ENTRIES: (memberId: string) =>
    `/trainer/trainer_progress_tracking/${encodeURIComponent(memberId)}/entries`,
  ENTRY_DETAIL: (memberId: string, entryId: string) =>
    `/trainer/trainer_progress_tracking/${encodeURIComponent(memberId)}/entries/${encodeURIComponent(entryId)}`,
  SUMMARY: (memberId: string) =>
    `/trainer/trainer_progress_tracking/${encodeURIComponent(memberId)}/summary`,
} as const;
