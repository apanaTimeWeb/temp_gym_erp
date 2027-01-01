// RESPONSIBILITY: 8-state canonical mock scenario catalog for system-ops-overview (Gate 9).
// FLOW: Unit specs and offline harness -> OVERVIEW_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { SUPERADMIN_OVERVIEW_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-constants/superadmin-overview.constants';
import {
  SystemOpsBackupStatus,
  SystemOpsHealthStatus,
  SystemOpsMigrationStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-constants/superadmin-overview.enums';

/** Canonical 8-state harness scenarios matching Release Freeze Gate 9. */
export const OVERVIEW_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: {
    statusCode: HttpStatus.OK,
    summary: {
      infrastructureStatus: SystemOpsHealthStatus.HEALTHY,
      pendingJobs: 2,
      lastBackupAt: '2026-12-23T10:00:00.000Z',
      backupStatus: SystemOpsBackupStatus.HEALTHY,
      migrationStatus: SystemOpsMigrationStatus.UP_TO_DATE,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    summary: {
      infrastructureStatus: SystemOpsHealthStatus.DEGRADED,
      pendingJobs: 0,
      lastBackupAt: null,
      backupStatus: SystemOpsBackupStatus.DEGRADED,
      migrationStatus: SystemOpsMigrationStatus.UP_TO_DATE,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: SUPERADMIN_OVERVIEW_ERROR_CODES.UNAUTHENTICATED,
  },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, errorCode: 'SYSTEM.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, errorCode: 'VALIDATION.DTO.FAILED' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'SYSTEM.GATEWAY.TIMEOUT' },
});
