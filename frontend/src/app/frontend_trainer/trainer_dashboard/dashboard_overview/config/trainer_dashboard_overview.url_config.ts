// RESPONSIBILITY: Canonical navigation and API endpoint contract owned strictly 1:1 by trainer_dashboard/dashboard_overview.
// DATA FLOW: Feature navigation/API consumers -> named URL constants -> TRAINER_DASHBOARD_OVERVIEW_ROUTES / TRAINER_DASHBOARD_OVERVIEW_API.

const TRAINER_DASHBOARD_OVERVIEW_PAGE_DASHBOARD = '/frontend_trainer/trainer_dashboard/dashboard_overview';
const TRAINER_DASHBOARD_OVERVIEW_PAGE_LIST = '/frontend_trainer/trainer_dashboard/dashboard_overview';
const TRAINER_DASHBOARD_OVERVIEW_PAGE_SESSIONS = '/frontend_trainer/trainer_coaching/coaching_sessions';
const TRAINER_DASHBOARD_OVERVIEW_PAGE_WORKOUT = '/frontend_trainer/trainer_coaching/coaching_workout_plans';
const TRAINER_DASHBOARD_OVERVIEW_PAGE_ATTENDANCE = '/frontend_trainer/trainer_operations/operations_member_attendance';
const TRAINER_DASHBOARD_OVERVIEW_PAGE_MEMBERS = '/frontend_trainer/trainer_members/members_directory_and_profile';
const TRAINER_DASHBOARD_OVERVIEW_PAGE_LIBRARY = '/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments';
const TRAINER_DASHBOARD_OVERVIEW_PAGE_PROGRESS_TRACKING = '/frontend_trainer/trainer_coaching/coaching_individual_progress';
const TRAINER_DASHBOARD_OVERVIEW_PAGE_SCHEDULE = '/frontend_trainer/trainer_operations/operations_weekly_availability';

const TRAINER_DASHBOARD_OVERVIEW_API_STATS = '/api/v1/trainer/trainer_dashboard/stats';

export const TRAINER_DASHBOARD_OVERVIEW_ROUTES = {
  DASHBOARD: TRAINER_DASHBOARD_OVERVIEW_PAGE_DASHBOARD,
  LIST: TRAINER_DASHBOARD_OVERVIEW_PAGE_LIST,
  SESSIONS: TRAINER_DASHBOARD_OVERVIEW_PAGE_SESSIONS,
  WORKOUT: TRAINER_DASHBOARD_OVERVIEW_PAGE_WORKOUT,
  ATTENDANCE: TRAINER_DASHBOARD_OVERVIEW_PAGE_ATTENDANCE,
  MEMBERS: TRAINER_DASHBOARD_OVERVIEW_PAGE_MEMBERS,
  LIBRARY: TRAINER_DASHBOARD_OVERVIEW_PAGE_LIBRARY,
  PROGRESS_TRACKING: TRAINER_DASHBOARD_OVERVIEW_PAGE_PROGRESS_TRACKING,
  SCHEDULE: TRAINER_DASHBOARD_OVERVIEW_PAGE_SCHEDULE,
} as const;

export const TRAINER_DASHBOARD_OVERVIEW_API = {
  STATS: TRAINER_DASHBOARD_OVERVIEW_API_STATS,
} as const;
