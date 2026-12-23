// RESPONSIBILITY: 8-state canonical mock scenario catalog for system-ops-cache-management (Gate 9).
// FLOW: Unit specs and offline harness -> CACHE_MANAGEMENT_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { SUPERADMIN_CACHE_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.constants';
import { CacheConnectionStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.enums';

/** Canonical 8-state harness scenarios matching Release Freeze Gate 9. */
export const CACHE_MANAGEMENT_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: {
    statusCode: HttpStatus.OK,
    telemetry: {
      status: CacheConnectionStatus.CONNECTED,
      memoryUsagePercent: 42.5,
      hitRatioPercent: 93.2,
      totalKeysCached: 1240,
      uptimeHours: 72.5,
    },
    tenants: [{ id: '99000000-0000-4000-8000-000000002811', name: 'Apex Fitness' }],
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    telemetry: {
      status: CacheConnectionStatus.DISCONNECTED,
      memoryUsagePercent: 0,
      hitRatioPercent: 0,
      totalKeysCached: 0,
      uptimeHours: 0,
    },
    tenants: [] as Array<{ id: string; name: string }>,
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: SUPERADMIN_CACHE_ERROR_CODES.UNAUTHENTICATED,
  },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: SUPERADMIN_CACHE_ERROR_CODES.TENANT_NOT_FOUND,
  },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, errorCode: 'VALIDATION.DTO.FAILED' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'SYSTEM.GATEWAY.TIMEOUT' },
});
