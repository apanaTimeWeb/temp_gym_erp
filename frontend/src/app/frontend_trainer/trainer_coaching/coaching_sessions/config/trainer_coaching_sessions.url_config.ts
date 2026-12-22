// trainer_coaching_sessions.url_config.ts
// RESPONSIBILITY: Canonical navigation and API endpoint contract owned only by coaching_sessions.
// DATA FLOW: feature navigation/API consumers -> typed ROUTES and API constants.

export const TRAINER_COACHING_SESSIONS_ROUTES = {
  DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  LIST: '/frontend_trainer/trainer_coaching/coaching_sessions',
} as const;

export const TRAINER_COACHING_SESSIONS_API = {
  LIST: '/trainer/sessions',
  CREATE: '/trainer/sessions',
  UPDATE: (id: string) => `/trainer/trainer_sessions/${encodeURIComponent(id)}`,
  CANCEL: (id: string) => `/trainer/trainer_sessions/${encodeURIComponent(id)}`,
  MARK_ATTENDANCE: (id: string) => `/trainer/trainer_sessions/${encodeURIComponent(id)}/attendance`,
  MARK_NO_SHOW: (id: string) => `/trainer/trainer_sessions/${encodeURIComponent(id)}/attendance`,
  MEMBERS: '/trainer/trainer_sessions/members',
  BOOKING_REQUESTS: '/trainer/trainer_sessions/booking-requests',
  ACCEPT_BOOKING_REQUEST: (id: string) =>
    `/trainer/trainer_sessions/booking-requests/${encodeURIComponent(id)}/accept`,
  DECLINE_BOOKING_REQUEST: (id: string) =>
    `/trainer/trainer_sessions/booking-requests/${encodeURIComponent(id)}/decline`,
} as const;
