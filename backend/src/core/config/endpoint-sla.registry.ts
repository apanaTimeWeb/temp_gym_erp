// RESPONSIBILITY: Authoritative central registry of API response-time SLA tiers for all endpoints (Rule 59).
// FLOW: CI SLA verification & OpenAPI metadata -> ENDPOINT_SLA_REGISTRY -> verified latency budgets.

/**
 * Standard API SLA tiers defined by Rule 59.
 */
export enum EndpointSlaTier {
  TIER_1_REAL_TIME = 'TIER_1_REAL_TIME',
  TIER_2_STANDARD_CRUD = 'TIER_2_STANDARD_CRUD',
  TIER_3_COMPLEX_SYNC = 'TIER_3_COMPLEX_SYNC',
  TIER_4_ASYNC_BACKGROUND = 'TIER_4_ASYNC_BACKGROUND',
}

/**
 * Latency ceiling in milliseconds paired with each SLA tier.
 */
export const SLA_TIER_BUDGET_MS: Readonly<Record<EndpointSlaTier, number>> = {
  [EndpointSlaTier.TIER_1_REAL_TIME]: 50,
  [EndpointSlaTier.TIER_2_STANDARD_CRUD]: 200,
  [EndpointSlaTier.TIER_3_COMPLEX_SYNC]: 500,
  [EndpointSlaTier.TIER_4_ASYNC_BACKGROUND]: 500,
};

/**
 * Single registered endpoint SLA declaration.
 */
export interface EndpointSlaEntry {
  readonly method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly path: string;
  readonly owner: string;
  readonly tier: EndpointSlaTier;
  readonly budgetMs: number;
  readonly idempotencyRequired: boolean;
}

/**
 * Authoritative SLA registry for operational probes plus verified backend-auth and backend-public contracts.
 * Extend this array in the same commit as every new controller endpoint (Rule 59).
 */
export const ENDPOINT_SLA_REGISTRY: readonly EndpointSlaEntry[] = [
  {
    method: 'GET',
    path: '/health/live',
    owner: 'core-health',
    tier: EndpointSlaTier.TIER_1_REAL_TIME,
    budgetMs: 50,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/health/ready',
    owner: 'core-health',
    tier: EndpointSlaTier.TIER_1_REAL_TIME,
    budgetMs: 50,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/health/deep',
    owner: 'core-health',
    tier: EndpointSlaTier.TIER_3_COMPLEX_SYNC,
    budgetMs: 500,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/metrics',
    owner: 'infrastructure-metrics',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },

  // Verified backend-auth endpoints (matched to frontend_auth url_config.ts)
  {
    method: 'POST',
    path: '/api/v1/auth/login',
    owner: 'auth-login/login-credentials-and-demo-access',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: true,
  },
  {
    method: 'GET',
    path: '/api/v1/auth/me',
    owner: 'auth-session/session-status-refresh-and-restore',
    tier: EndpointSlaTier.TIER_1_REAL_TIME,
    budgetMs: 50,
    idempotencyRequired: false,
  },
  {
    method: 'POST',
    path: '/api/v1/auth/refresh',
    owner: 'auth-session/session-status-refresh-and-restore',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: true,
  },
  {
    method: 'POST',
    path: '/api/v1/auth/logout',
    owner: 'auth-logout/logout-session-termination',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: true,
  },
  {
    method: 'POST',
    path: '/api/v1/auth/set-cookie',
    owner: 'auth-session/session-status-refresh-and-restore',
    tier: EndpointSlaTier.TIER_1_REAL_TIME,
    budgetMs: 50,
    idempotencyRequired: false,
  },
  {
    method: 'POST',
    path: '/api/v1/auth/set_cookie',
    owner: 'auth-session/session-status-refresh-and-restore',
    tier: EndpointSlaTier.TIER_1_REAL_TIME,
    budgetMs: 50,
    idempotencyRequired: false,
  },
  {
    method: 'POST',
    path: '/api/v1/auth/exit-ghost-login',
    owner: 'auth-session/session-ghost-restoration',
    tier: EndpointSlaTier.TIER_1_REAL_TIME,
    budgetMs: 50,
    idempotencyRequired: true,
  },
  {
    method: 'POST',
    path: '/api/v1/auth/exit_ghost_login',
    owner: 'auth-session/session-ghost-restoration',
    tier: EndpointSlaTier.TIER_1_REAL_TIME,
    budgetMs: 50,
    idempotencyRequired: true,
  },

  // Verified backend-public endpoints (matched to frontend_public url_config.ts)
  {
    method: 'POST',
    path: '/api/v1/landing/bookings',
    owner: 'public-landing/landing-booking',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: true,
  },
  {
    method: 'POST',
    path: '/api/v1/landing/contact',
    owner: 'public-landing/landing-contact',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: true,
  },

  // Verified Wave 2A backend-superadmin endpoints
  {
    method: 'GET',
    path: '/api/v1/superadmin/gyms',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/gyms/stats',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/gyms/export',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_4_ASYNC_BACKGROUND,
    budgetMs: 500,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/gyms/:gymId',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'POST',
    path: '/api/v1/superadmin/gyms',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_3_COMPLEX_SYNC,
    budgetMs: 500,
    idempotencyRequired: true,
  },
  {
    method: 'POST',
    path: '/api/v1/superadmin/gyms/provision',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_3_COMPLEX_SYNC,
    budgetMs: 500,
    idempotencyRequired: false,
  },
  {
    method: 'PATCH',
    path: '/api/v1/superadmin/gyms/:gymId',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'PATCH',
    path: '/api/v1/superadmin/gyms/:gymId/status',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'POST',
    path: '/api/v1/superadmin/gyms/:gymId/impersonate',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'DELETE',
    path: '/api/v1/superadmin/gyms/:gymId',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/gym-detail/business-overview',
    owner: 'superadmin-gyms/gyms-detail',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/team',
    owner: 'superadmin-team/team-management',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'PATCH',
    path: '/api/v1/superadmin/team/alerts',
    owner: 'superadmin-team/team-management',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },

  // Verified Wave 2A backend-superadmin endpoints
  {
    method: 'GET',
    path: '/api/v1/superadmin/gyms',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/gyms/stats',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/gyms/export',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_4_ASYNC_BACKGROUND,
    budgetMs: 500,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/gyms/:gymId',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'POST',
    path: '/api/v1/superadmin/gyms',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_3_COMPLEX_SYNC,
    budgetMs: 500,
    idempotencyRequired: true,
  },
  {
    method: 'POST',
    path: '/api/v1/superadmin/gyms/provision',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_3_COMPLEX_SYNC,
    budgetMs: 500,
    idempotencyRequired: false,
  },
  {
    method: 'PATCH',
    path: '/api/v1/superadmin/gyms/:gymId',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'PATCH',
    path: '/api/v1/superadmin/gyms/:gymId/status',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'POST',
    path: '/api/v1/superadmin/gyms/:gymId/impersonate',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'DELETE',
    path: '/api/v1/superadmin/gyms/:gymId',
    owner: 'superadmin-gyms/gyms-directory',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/gym-detail/business-overview',
    owner: 'superadmin-gyms/gyms-detail',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'GET',
    path: '/api/v1/superadmin/team',
    owner: 'superadmin-team/team-management',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
  {
    method: 'PATCH',
    path: '/api/v1/superadmin/team/alerts',
    owner: 'superadmin-team/team-management',
    tier: EndpointSlaTier.TIER_2_STANDARD_CRUD,
    budgetMs: 200,
    idempotencyRequired: false,
  },
] as const;
