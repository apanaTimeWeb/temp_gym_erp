// RESPONSIBILITY: 8-state canonical mock scenario catalog for system-ops-migrations (Gate 9).
// FLOW: Unit specs and offline harness -> MIGRATIONS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { SUPERADMIN_MIGRATIONS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.constants';
import { MigrationWireStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.enums';

/** Canonical 8-state harness scenarios matching Release Freeze Gate 9. */
export const MIGRATIONS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: {
    statusCode: HttpStatus.OK,
    runs: [
      {
        id: '99000000-0000-4000-8000-000000003131',
        version: 'v1.6.0',
        description: 'Schema rollout from v1.5.0 to v1.6.0',
        appliedAt: '2026-12-23T10:00:00.000Z',
        status: MigrationWireStatus.COMPLETED,
        targetTenants: 'Iron Peak Gym',
        durationMs: 4200,
        errorLog: null,
        executedAt: '2026-12-23T09:59:55.800Z',
      },
    ],
  },
  EMPTY: { statusCode: HttpStatus.OK, runs: [] as Array<{ id: string }> },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: SUPERADMIN_MIGRATIONS_ERROR_CODES.UNAUTHENTICATED,
  },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: SUPERADMIN_MIGRATIONS_ERROR_CODES.NO_ACTIVE_TENANTS,
  },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, errorCode: 'VALIDATION.DTO.FAILED' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'SYSTEM.GATEWAY.TIMEOUT' },
});
