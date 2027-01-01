// RESPONSIBILITY: Owns strictly the route and API endpoint prefixes owned by communications_history.
/**
 * @description Canonical URL/API registry for the Manager communications history leaf (Rule 11 strict 1:1 ownership).
 * @dependencies Consumed only by communications_history API callers and navigation routes.
 * @edge-case Exports only MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES and MANAGER_COMMUNICATIONS_CAMPAIGNS_API.
 */
const MANAGER_COMMUNICATIONS_HISTORY_UI_HOME =
  '/frontend_manager/manager_communications/communications_history' as const;
const MANAGER_COMMUNICATIONS_HISTORY_API_CAMPAIGNS =
  '/api/v1/manager/communications/campaigns' as const;
const MANAGER_COMMUNICATIONS_HISTORY_API_KPIS =
  '/api/v1/manager/communications/kpis' as const;

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES = {
  UI: {
    HOME: MANAGER_COMMUNICATIONS_HISTORY_UI_HOME,
  },
  PATHS: {
    LEAF: MANAGER_COMMUNICATIONS_HISTORY_UI_HOME,
  },
} as const;

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_API = {
  CAMPAIGNS: MANAGER_COMMUNICATIONS_HISTORY_API_CAMPAIGNS,
  KPIS: MANAGER_COMMUNICATIONS_HISTORY_API_KPIS,
} as const;
