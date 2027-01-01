// RESPONSIBILITY: Canonical navigation and API endpoint contract owned strictly 1:1 by trainer_account/account_security.
// DATA FLOW: Feature navigation/API consumers -> named URL constants -> TRAINER_ACCOUNT_SECURITY_ROUTES / TRAINER_ACCOUNT_SECURITY_API.

const TRAINER_ACCOUNT_SECURITY_PAGE_DASHBOARD = '/frontend_trainer/trainer_dashboard/dashboard_overview';
const TRAINER_ACCOUNT_SECURITY_PAGE_LIST = '/frontend_trainer/trainer_account/account_security';
const TRAINER_ACCOUNT_SECURITY_PAGE_PERSONAL_PROFILE = '/frontend_trainer/trainer_account/account_personal_profile';

const TRAINER_ACCOUNT_SECURITY_API_SECURITY = '/api/v1/trainer/trainer_profile/security';
const TRAINER_ACCOUNT_SECURITY_API_PASSWORD = '/api/v1/trainer/trainer_profile/password';

export const TRAINER_ACCOUNT_SECURITY_ROUTES = {
  DASHBOARD: TRAINER_ACCOUNT_SECURITY_PAGE_DASHBOARD,
  LIST: TRAINER_ACCOUNT_SECURITY_PAGE_LIST,
  PERSONAL_PROFILE: TRAINER_ACCOUNT_SECURITY_PAGE_PERSONAL_PROFILE,
} as const;

export const TRAINER_ACCOUNT_SECURITY_API = {
  SECURITY: TRAINER_ACCOUNT_SECURITY_API_SECURITY,
  PASSWORD: TRAINER_ACCOUNT_SECURITY_API_PASSWORD,
} as const;
