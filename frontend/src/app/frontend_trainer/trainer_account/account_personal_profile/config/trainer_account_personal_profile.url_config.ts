// RESPONSIBILITY: Canonical personal-profile navigation and API endpoint contract owned strictly 1:1 by trainer_account/account_personal_profile.
// DATA FLOW: Feature navigation/API consumers -> named URL constants -> TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES / TRAINER_ACCOUNT_PERSONAL_PROFILE_API.

const TRAINER_ACCOUNT_PERSONAL_PROFILE_PAGE_DASHBOARD = '/frontend_trainer/trainer_dashboard/dashboard_overview';
const TRAINER_ACCOUNT_PERSONAL_PROFILE_PAGE_LIST = '/frontend_trainer/trainer_account/account_personal_profile';
const TRAINER_ACCOUNT_PERSONAL_PROFILE_PAGE_SECURITY = '/frontend_trainer/trainer_account/account_security';

const TRAINER_ACCOUNT_PERSONAL_PROFILE_API_PROFILE = '/api/v1/trainer/profile';

export const TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES = {
  DASHBOARD: TRAINER_ACCOUNT_PERSONAL_PROFILE_PAGE_DASHBOARD,
  LIST: TRAINER_ACCOUNT_PERSONAL_PROFILE_PAGE_LIST,
  SECURITY: TRAINER_ACCOUNT_PERSONAL_PROFILE_PAGE_SECURITY,
} as const;

export const TRAINER_ACCOUNT_PERSONAL_PROFILE_API = {
  PROFILE: TRAINER_ACCOUNT_PERSONAL_PROFILE_API_PROFILE,
} as const;
