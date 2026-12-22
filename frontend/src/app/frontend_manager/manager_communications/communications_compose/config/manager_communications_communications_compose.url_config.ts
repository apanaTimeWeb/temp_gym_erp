// RESPONSIBILITY: Owns strictly the route and API endpoint prefixes owned by communications_compose.
/**
 * @description Canonical URL/API registry for the Manager communications compose leaf (Rule 11 strict 1:1 ownership).
 * @dependencies Consumed only by communications_compose API callers and navigation routes.
 * @edge-case Dynamic path segments are validated and URL-encoded so empty or traversal segments fail closed.
 */
function encodeManagerCommunicationsComposePathSegment(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed === '.' || trimmed === '..') {
    throw new Error('Invalid route segment for communications_compose API URL');
  }
  return encodeURIComponent(trimmed);
}

const MANAGER_COMMUNICATIONS_COMPOSE_UI_HOME =
  '/frontend_manager/manager_communications/communications_compose' as const;
const MANAGER_COMMUNICATIONS_COMPOSE_API_CAMPAIGNS =
  '/api/v1/manager/communications/campaigns' as const;

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES = {
  UI: {
    HOME: MANAGER_COMMUNICATIONS_COMPOSE_UI_HOME,
  },
  PATHS: {
    LEAF: MANAGER_COMMUNICATIONS_COMPOSE_UI_HOME,
  },
} as const;

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_API = {
  CAMPAIGNS: MANAGER_COMMUNICATIONS_COMPOSE_API_CAMPAIGNS,
  SEGMENT: (segment: string) =>
    `/api/v1/manager/communications/segments/${encodeManagerCommunicationsComposePathSegment(segment)}`,
} as const;
