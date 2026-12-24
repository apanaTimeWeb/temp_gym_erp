// RESPONSIBILITY: 8-state mock scenario catalog for offline unit/contract verification of data-export-requests (Rule 49).
// FLOW: Unit/contract specs -> DATA_EXPORT_MOCK_SCENARIOS.

export type DataExportScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface DataExportMockScenario {
  readonly state: DataExportScenarioState;
  readonly httpStatus: number;
  readonly errorCode: string | null;
  readonly description: string;
}

export const DATA_EXPORT_MOCK_SCENARIOS: Readonly<Record<DataExportScenarioState, DataExportMockScenario>> = {
  ACTIVE: {
    state: 'ACTIVE',
    httpStatus: 202,
    errorCode: null,
    description: 'Valid export request persisted as PENDING with 48h expiry and EXPORT.DATA.REQUESTED outbox event.',
  },
  EMPTY: {
    state: 'EMPTY',
    httpStatus: 202,
    errorCode: null,
    description: 'Queue succeeds for a date range containing zero matching source rows (worker emits empty file).',
  },
  UNAUTHORIZED: {
    state: 'UNAUTHORIZED',
    httpStatus: 401,
    errorCode: 'DATA_EXPORT.AUTH.UNAUTHENTICATED',
    description: 'Missing or unverified authenticated actor on POST /api/v1/admin/data-export/requests.',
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
    errorCode: 'DATA_EXPORT.BRANCH.NOT_FOUND',
    description: 'Requested branchId does not exist or belongs to another gym.',
  },
  VALIDATION_ERROR: {
    state: 'VALIDATION_ERROR',
    httpStatus: 400,
    errorCode: 'DATA_EXPORT.DATES.INVALID',
    description: 'Invalid dataType, format, branchId UUID, calendar date, or range span > 366 days.',
  },
  SERVER_500: {
    state: 'SERVER_500',
    httpStatus: 500,
    errorCode: 'DATA_EXPORT.MUTATION.FAILED',
    description: 'Unexpected TENANT_DB failure mapped to safe sanitized 500 exception.',
  },
  TIMEOUT: {
    state: 'TIMEOUT',
    httpStatus: 504,
    errorCode: 'DATA_EXPORT.MUTATION.FAILED',
    description: 'Statement timeout exceeded during branch check or enqueue transaction.',
  },
};
