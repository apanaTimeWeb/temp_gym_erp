// RESPONSIBILITY: 8-state canonical mock scenario catalog for system-ops-backups (Gate 9).
// FLOW: Unit specs and offline harness -> BACKUPS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { SUPERADMIN_BACKUPS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';
import {
  BackupHealthStatus,
  BackupWireStatus,
  PlatformBackupRestoreStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';

import type {
  BackupHealthWire,
  BackupRecordWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';

const SAMPLE_RECORD: BackupRecordWire = {
  id: '88000000-0000-4000-8000-000000002701',
  tenantName: 'Apex Strength Studio',
  databaseName: 'smart_gym_tenant_apex',
  sizeMB: 256,
  status: BackupWireStatus.SUCCESS,
  timestamp: '2026-12-23T02:00:00.000Z',
};

const SAMPLE_HEALTH: BackupHealthWire = {
  summary: {
    healthy: 1,
    warning: 0,
    failed: 0,
    lastRestoreTest: '2026-12-22',
    restoreTestStatus: PlatformBackupRestoreStatus.PASSED,
    recoveryPointTarget: '24 hours',
    recoveryTimeTarget: '4 hours',
  },
  tenants: [
    {
      gym: 'Apex Strength Studio',
      lastBackup: '2026-12-23T02:00:00.000Z',
      size: '256 MB',
      ageHours: 2,
      status: BackupHealthStatus.HEALTHY,
    },
  ],
  restoreHistory: [
    {
      date: '2026-12-22',
      scope: 'Apex Strength Studio',
      durationMinutes: 18,
      status: PlatformBackupRestoreStatus.PASSED,
    },
  ],
};

/** Canonical 8-state harness scenarios matching Release Freeze Gate 9. */
export const BACKUPS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: { statusCode: HttpStatus.OK, items: [SAMPLE_RECORD], health: SAMPLE_HEALTH },
  EMPTY: { statusCode: HttpStatus.OK, items: [] as BackupRecordWire[], restoreHistory: [] },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: SUPERADMIN_BACKUPS_ERROR_CODES.UNAUTHENTICATED,
  },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: SUPERADMIN_BACKUPS_ERROR_CODES.SNAPSHOT_NOT_FOUND,
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: SUPERADMIN_BACKUPS_ERROR_CODES.INVALID_CRON,
  },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'SYSTEM.GATEWAY.TIMEOUT' },
});
