// RESPONSIBILITY: Owns strictly the route and API endpoint prefixes owned by communications_churn_recovery.
/**
 * @description Canonical URL/API registry for the Manager communications churn-recovery leaf (Rule 11 strict 1:1 ownership).
 * @dependencies Consumed only by communications_churn_recovery API callers and navigation routes.
 * @edge-case Exports only MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES and MANAGER_COMMUNICATIONS_CAMPAIGNS_API.
 */
const MANAGER_COMMUNICATIONS_CHURN_RECOVERY_UI_HOME =
  '/frontend_manager/manager_communications/communications_churn_recovery' as const;
const MANAGER_COMMUNICATIONS_CHURN_RECOVERY_API_CHURNED_MEMBERS =
  '/api/v1/manager/communications/churned-members' as const;
const MANAGER_COMMUNICATIONS_CHURN_RECOVERY_API_CHURN_KPIS =
  '/api/v1/manager/communications/churn-kpis' as const;
const MANAGER_COMMUNICATIONS_CHURN_RECOVERY_API_WIN_BACK =
  '/api/v1/manager/communications/win-back' as const;

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES = {
  UI: {
    HOME: MANAGER_COMMUNICATIONS_CHURN_RECOVERY_UI_HOME,
  },
  PATHS: {
    LEAF: MANAGER_COMMUNICATIONS_CHURN_RECOVERY_UI_HOME,
  },
} as const;

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_API = {
  CHURNED_MEMBERS: MANAGER_COMMUNICATIONS_CHURN_RECOVERY_API_CHURNED_MEMBERS,
  CHURN_KPIS: MANAGER_COMMUNICATIONS_CHURN_RECOVERY_API_CHURN_KPIS,
  WIN_BACK: MANAGER_COMMUNICATIONS_CHURN_RECOVERY_API_WIN_BACK,
} as const;
