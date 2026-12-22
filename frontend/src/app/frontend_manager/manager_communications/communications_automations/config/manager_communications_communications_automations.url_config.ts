// RESPONSIBILITY: Owns strictly 1:1 routes and API endpoints for the communications_automations submodule (Rule 11).

function encodeManagerCommunicationsAutomationsPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') {
    throw new TypeError('Invalid automation identifier');
  }
  return encodeURIComponent(id);
}

const MANAGER_COMMUNICATIONS_AUTOMATIONS_UI_HOME_URL =
  '/frontend_manager/manager_communications/communications_automations' as const;
const MANAGER_COMMUNICATIONS_AUTOMATIONS_API_BASE_URL =
  '/api/v1/manager/communications/automations' as const;

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES = {
  UI: {
    HOME: MANAGER_COMMUNICATIONS_AUTOMATIONS_UI_HOME_URL,
  },
  PATHS: {
    ROOT_COMPATIBILITY: null,
    LEAF: MANAGER_COMMUNICATIONS_AUTOMATIONS_UI_HOME_URL,
  },
} as const;

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_API = {
  AUTOMATIONS: MANAGER_COMMUNICATIONS_AUTOMATIONS_API_BASE_URL,
  AUTOMATION: (id: string) =>
    `${MANAGER_COMMUNICATIONS_AUTOMATIONS_API_BASE_URL}/${encodeManagerCommunicationsAutomationsPathSegment(id)}`,
} as const;
