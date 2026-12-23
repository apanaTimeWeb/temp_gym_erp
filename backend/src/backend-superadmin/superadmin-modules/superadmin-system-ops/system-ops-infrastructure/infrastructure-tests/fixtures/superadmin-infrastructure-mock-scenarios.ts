// RESPONSIBILITY: 8-state canonical mock scenario catalog for system-ops-infrastructure (Gate 9).
// FLOW: Unit specs and offline harness -> INFRASTRUCTURE_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { SUPERADMIN_INFRASTRUCTURE_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.constants';
import { InfrastructureNodeStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.enums';

/** Canonical 8-state harness scenarios matching Release Freeze Gate 9. */
export const INFRASTRUCTURE_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: {
    statusCode: HttpStatus.OK,
    nodes: [
      {
        id: 'app-primary',
        name: 'app-primary',
        region: 'local',
        status: InfrastructureNodeStatus.HEALTHY,
        cpuPercent: null,
        memoryPercent: 45,
        diskPercent: null,
        uptime: '2h 10m',
        lastChecked: '2026-12-23T12:00:00.000Z',
      },
    ],
  },
  EMPTY: { statusCode: HttpStatus.OK, nodes: [], uptimeHistory: [] },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: SUPERADMIN_INFRASTRUCTURE_ERROR_CODES.UNAUTHENTICATED,
  },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, errorCode: 'SYSTEM.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, errorCode: 'VALIDATION.DTO.FAILED' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'SYSTEM.GATEWAY.TIMEOUT' },
});
