/** Canonical scenario registry for cross-domain report overview MSW tests and standalone harness. */
export const ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_SCENARIOS = {
  ACTIVE_RECORDS: {
    id: 'ACTIVE_RECORDS',
    appliesLocally: true,
    fixture: 'OVERVIEW_ACTIVE',
  },
  EMPTY_DATA: {
    id: 'EMPTY_DATA',
    appliesLocally: true,
    fixture: 'OVERVIEW_EMPTY',
  },
  SERVER_500_ERROR: {
    id: 'SERVER_500_ERROR',
    appliesLocally: true,
    owner: 'MSW handler override for /admin/reports/cross-domain/overview',
    reason: 'Simulates HTTP 500 ApiFailure envelope on overview query.',
  },
  NETWORK_TIMEOUT: {
    id: 'NETWORK_TIMEOUT',
    appliesLocally: true,
    owner: 'MSW network error override for /admin/reports/cross-domain/overview',
    reason: 'Simulates network failure so error/retry state can be verified.',
  },
  UNAUTHORIZED_401: {
    id: 'UNAUTHORIZED_401',
    appliesLocally: false,
    owner: 'host/domain authorization guard',
    reason: 'Session invalidation and 401 refresh lock remain centralized in @/lib/api.',
  },
} as const;
