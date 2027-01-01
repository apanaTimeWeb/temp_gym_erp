// RESPONSIBILITY: 8-state canonical mock scenario catalog for system-ops-jobs (Gate 9).
// FLOW: Unit specs and offline harness -> JOBS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { SUPERADMIN_JOBS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';
import { BackgroundJobStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.enums';

/** Canonical 8-state harness scenarios matching Release Freeze Gate 9. */
export const JOBS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: {
    statusCode: HttpStatus.OK,
    jobs: [
      {
        id: '99000000-0000-4000-8000-000000003011',
        queueName: 'billing',
        jobName: 'billing.invoice.generate',
        status: BackgroundJobStatus.DELAYED,
        attempts: 0,
        createdAt: '2026-12-23T10:00:00.000Z',
        payload: { invoiceCode: 'INV-1001', apiKey: '[REDACTED]' },
      },
    ],
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    jobs: [] as Array<{ id: string }>,
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: SUPERADMIN_JOBS_ERROR_CODES.UNAUTHENTICATED,
  },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: SUPERADMIN_JOBS_ERROR_CODES.NOT_FOUND,
  },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, errorCode: 'VALIDATION.DTO.FAILED' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'SYSTEM.GATEWAY.TIMEOUT' },
});
