// RESPONSIBILITY: Provides canonical 8-state mock scenario catalog for maintenance-requests tests (Gate 9).
// FLOW: Contract specs / frontend mocks -> MAINTENANCE_MOCK_SCENARIOS -> deterministic ApiResponse<T> shapes.

import { HttpStatus } from '@nestjs/common';

import {
  MaintenancePriority,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';

import type { MaintenanceTicketWire } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';

const SAMPLE_TICKET: MaintenanceTicketWire = {
  id: '33333333-3333-4333-8333-333333333333',
  title: 'AC not cooling',
  equipment: 'AC Unit - Cardio Zone',
  status: MaintenanceStatus.IN_PROGRESS,
  priority: MaintenancePriority.HIGH,
  assignedVendor: 'CoolTech Services',
  estimatedCost: 150000,
  estimatedCostMinor: 150000,
  currency: 'INR',
  reportedAt: '2026-12-20T14:30:00.000Z',
};

/** 8-state mock catalog matching ApiSuccess<T> / ApiFailure canonical envelope. */
export const MAINTENANCE_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'Maintenance requests loaded.', data: [SAMPLE_TICKET], requestId: 'req-active' },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'No maintenance requests found.', data: [], requestId: 'req-empty' },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: { success: false, data: null, statusCode: HttpStatus.UNAUTHORIZED, error: 'Unauthorized', errorCode: 'MAINTENANCE.AUTH.UNAUTHENTICATED', message: 'Authentication is required to access maintenance requests.', requestId: 'req-401' },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: { success: false, data: null, statusCode: HttpStatus.FORBIDDEN, error: 'Forbidden', errorCode: 'AUTH.ROLE.FORBIDDEN', message: 'Insufficient role permissions.', requestId: 'req-403' },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: { success: false, data: null, statusCode: HttpStatus.NOT_FOUND, error: 'Not Found', errorCode: 'MAINTENANCE.TICKET.NOT_FOUND', message: 'The requested maintenance ticket was not found.', requestId: 'req-404' },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      data: null,
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      errorCode: 'COMMON.VALIDATION.FAILED',
      message: 'Validation failed.',
      validationErrors: [{ field: 'estimatedCostMinor', message: 'estimatedCostMinor must not be less than 0' }],
      requestId: 'req-400',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: { success: false, data: null, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, error: 'Internal Server Error', errorCode: 'MAINTENANCE.TICKET.QUERY_FAILED', message: 'Unable to load maintenance requests right now.', requestId: 'req-500' },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: { success: false, data: null, statusCode: HttpStatus.GATEWAY_TIMEOUT, error: 'Gateway Timeout', errorCode: 'COMMON.REQUEST.TIMEOUT', message: 'Request timed out.', requestId: 'req-504' },
  },
} as const;
