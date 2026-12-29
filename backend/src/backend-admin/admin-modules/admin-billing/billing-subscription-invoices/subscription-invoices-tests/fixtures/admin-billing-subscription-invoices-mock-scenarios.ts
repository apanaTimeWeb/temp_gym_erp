// RESPONSIBILITY: 8-state mock scenario catalog for offline unit/contract verification of billing-subscription-invoices (Rule 49).
// FLOW: Unit/contract specs -> SUB_INVOICES_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

export type SubInvoicesScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface SubInvoicesMockScenario {
  readonly state: SubInvoicesScenarioState;
  readonly httpStatus: number;
  readonly errorCode: string | null;
  readonly description: string;
}

export const SUB_INVOICES_MOCK_SCENARIOS: Readonly<Record<SubInvoicesScenarioState, SubInvoicesMockScenario>> = {
  ACTIVE: {
    state: 'ACTIVE',
    httpStatus: HttpStatus.OK,
    errorCode: null,
    description: 'Returns paginated MASTER_DB SaaS invoices scoped strictly to caller gymId.',
  },
  EMPTY: {
    state: 'EMPTY',
    httpStatus: HttpStatus.OK,
    errorCode: null,
    description: 'Returns empty array with meta.total=0 when gym has no SaaS invoices.',
  },
  UNAUTHORIZED: {
    state: 'UNAUTHORIZED',
    httpStatus: HttpStatus.UNAUTHORIZED,
    errorCode: 'SUB_INVOICES.AUTH.UNAUTHENTICATED',
    description: 'Missing or unverified authenticated actor.',
  },
  FORBIDDEN: {
    state: 'FORBIDDEN',
    httpStatus: HttpStatus.FORBIDDEN,
    errorCode: 'AUTH.FORBIDDEN',
    description: 'Caller role is not UserRole.ADMIN.',
  },
  NOT_FOUND: {
    state: 'NOT_FOUND',
    httpStatus: HttpStatus.NOT_FOUND,
    errorCode: 'SUB_INVOICES.NOT_FOUND',
    description: 'Reserved for single-invoice download contract once private signed URL flow is approved.',
  },
  VALIDATION_ERROR: {
    state: 'VALIDATION_ERROR',
    httpStatus: HttpStatus.BAD_REQUEST,
    errorCode: 'SUB_INVOICES.STATUS.INVALID',
    description: 'Invalid status filter or pagination bounds (limit > 100, page < 1, page > 10000).',
  },
  SERVER_500: {
    state: 'SERVER_500',
    httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'SUB_INVOICES.QUERY.FAILED',
    description: 'Unexpected MASTER_DB failure mapped to safe sanitized 500 exception.',
  },
  TIMEOUT: {
    state: 'TIMEOUT',
    httpStatus: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'SUB_INVOICES.QUERY.FAILED',
    description: 'Statement timeout exceeded on SaaS invoice query.',
  },
};
