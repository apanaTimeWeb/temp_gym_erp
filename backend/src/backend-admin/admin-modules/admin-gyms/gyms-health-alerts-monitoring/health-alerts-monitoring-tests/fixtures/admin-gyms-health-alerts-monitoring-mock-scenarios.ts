// RESPONSIBILITY: 8-state mock scenario catalog for offline unit/contract verification of gyms-health-alerts-monitoring (Rule 49).
// FLOW: Unit/contract specs -> HEALTH_ALERTS_MOCK_SCENARIOS.

export type HealthAlertsScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface HealthAlertsMockScenario {
  readonly state: HealthAlertsScenarioState;
  readonly httpStatus: number;
  readonly errorCode: string | null;
  readonly description: string;
}

export const HEALTH_ALERTS_MOCK_SCENARIOS: Readonly<Record<HealthAlertsScenarioState, HealthAlertsMockScenario>> = {
  ACTIVE: {
    state: 'ACTIVE',
    httpStatus: 200,
    errorCode: null,
    description: 'Returns active unresolved alerts with severity counts and dismiss transitions.',
  },
  EMPTY: {
    state: 'EMPTY',
    httpStatus: 200,
    errorCode: null,
    description: 'Returns empty alert array with meta.total=0 and all summary counts equal to 0.',
  },
  UNAUTHORIZED: {
    state: 'UNAUTHORIZED',
    httpStatus: 401,
    errorCode: 'HEALTH_ALERTS.AUTH.UNAUTHENTICATED',
    description: 'Missing or unverified authenticated actor.',
  },
  FORBIDDEN: {
    state: 'FORBIDDEN',
    httpStatus: 403,
    errorCode: 'AUTH.FORBIDDEN',
    description: 'Caller role is not UserRole.ADMIN.',
  },
  NOT_FOUND: {
    state: 'NOT_FOUND',
    httpStatus: 404,
    errorCode: 'HEALTH_ALERTS.NOT_FOUND',
    description: 'Requested alert does not exist or belongs to another gym.',
  },
  VALIDATION_ERROR: {
    state: 'VALIDATION_ERROR',
    httpStatus: 400,
    errorCode: 'HEALTH_ALERTS.INVALID_INPUT',
    description: 'Invalid severity filter, non-UUID branchId/id, or invalid pagination bounds.',
  },
  SERVER_500: {
    state: 'SERVER_500',
    httpStatus: 500,
    errorCode: 'HEALTH_ALERTS.QUERY.FAILED',
    description: 'Unexpected TENANT_DB failure mapped to safe sanitized 500 exception.',
  },
  TIMEOUT: {
    state: 'TIMEOUT',
    httpStatus: 504,
    errorCode: 'HEALTH_ALERTS.QUERY.FAILED',
    description: 'Statement timeout exceeded on alert list, summary, or dismiss transaction.',
  },
};
