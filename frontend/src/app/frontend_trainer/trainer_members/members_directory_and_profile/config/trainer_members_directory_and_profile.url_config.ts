// RESPONSIBILITY: Canonical navigation and backend API contract strictly owned by trainer_members/members_directory_and_profile.
// DATA FLOW: feature navigation/UI/API consumers -> typed route & API constants -> canonical HTTP & navigation contracts.

export const TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_members/members_directory_and_profile',
  PROGRESS_TRACKING: '/frontend_trainer/trainer_coaching/coaching_individual_progress',
  TRAINER_NOTES: '/frontend_trainer/trainer_members/members_trainer_notes',
  SESSIONS: '/frontend_trainer/trainer_coaching/coaching_sessions',
} as const;

export const TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API = {
  BASE: '/api/v1/trainer/members',
  STATS: '/api/v1/trainer/trainer_members/stats',
  GET_ONE: (id: string) => `/api/v1/trainer/trainer_members/${encodeURIComponent(id)}`,
  UPDATE: (id: string) => `/api/v1/trainer/trainer_members/${encodeURIComponent(id)}`,
  NOTES: (id: string) => `/api/v1/trainer/trainer_members/${encodeURIComponent(id)}/notes`,
  ATTENDANCE: (id: string) => `/api/v1/trainer/trainer_members/${encodeURIComponent(id)}/attendance`,
  BROADCAST: '/api/v1/trainer/trainer_members/broadcast',
  DIET_PLANS: '/api/v1/trainer/trainer_members/diet-plans',
  WORKOUT_PLANS: '/api/v1/trainer/trainer_members/workout-plans',
  PROGRESS_ENTRIES: (id: string) => `/api/v1/trainer/trainer_members/${encodeURIComponent(id)}/progress`,
} as const;
