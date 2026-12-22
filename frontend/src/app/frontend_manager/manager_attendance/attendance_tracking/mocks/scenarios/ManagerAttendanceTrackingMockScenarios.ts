// RESPONSIBILITY: Canonical MSW mock scenario registry for isolated attendance_tracking tests (Rule 75 & StatusCodes safe).
import { StatusCodes } from 'http-status-codes';

export const MANAGERATTENDANCEMANAGEMENT_MOCK_SCENARIOS = {
  ACTIVE: { status: StatusCodes.OK, kind: 'success' },
  EMPTY: { status: StatusCodes.OK, kind: 'empty' },
  SERVER_500: { status: StatusCodes.INTERNAL_SERVER_ERROR, kind: 'server-error' },
  TIMEOUT: { status: 0, kind: 'network-timeout' },
  UNAUTHORIZED: { status: StatusCodes.UNAUTHORIZED, kind: 'unauthorized' },
  INVALID: { status: StatusCodes.OK, kind: 'invalid-payload' },
  CANCELLED: { status: 0, kind: 'cancelled-request' },
  RETRY: { status: StatusCodes.SERVICE_UNAVAILABLE, kind: 'retry-then-success' },
} as const;

export const MANAGER_ATTENDANCE_TRACKING_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: StatusCodes.OK,
    envelope: {
      success: true,
      message: 'Fetched attendance records',
      requestId: '00000000-0000-4000-8000-000000000001',
    },
  },
  EMPTY_DATA: {
    status: StatusCodes.OK,
    envelope: {
      success: true,
      message: 'No attendance records found',
      data: { attendances: [], total: 0 },
      meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
      requestId: '00000000-0000-4000-8000-000000000002',
    },
  },
  SERVER_500_ERROR: {
    status: StatusCodes.INTERNAL_SERVER_ERROR,
    envelope: {
      success: false,
      message: 'Internal server error occurred',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'ERR_INTERNAL_500',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '00000000-0000-4000-8000-000000000500',
    },
  },
  NETWORK_TIMEOUT: {
    delayMs: 15000,
    status: StatusCodes.GATEWAY_TIMEOUT,
    envelope: {
      success: false,
      message: 'Gateway timeout',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'ERR_TIMEOUT',
      statusCode: StatusCodes.GATEWAY_TIMEOUT,
      requestId: '00000000-0000-4000-8000-000000000504',
    },
  },
  UNAUTHORIZED_401: {
    status: StatusCodes.UNAUTHORIZED,
    envelope: {
      success: false,
      message: 'Session expired',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'ERR_UNAUTHORIZED',
      statusCode: StatusCodes.UNAUTHORIZED,
      requestId: '00000000-0000-4000-8000-000000000401',
    },
  },
} as const;

export type ManagerAttendanceTrackingMockScenario = keyof typeof MANAGERATTENDANCEMANAGEMENT_MOCK_SCENARIOS;
