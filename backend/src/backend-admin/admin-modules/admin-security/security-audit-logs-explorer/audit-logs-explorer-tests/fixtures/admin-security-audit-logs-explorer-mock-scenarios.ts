// RESPONSIBILITY: 8-state deterministic mock scenario catalog for security-audit-logs-explorer (Rule 113).
// FLOW: Unit tests & offline harness -> zero external DB/network deps.

import { HttpStatus } from '@nestjs/common';

import {
  AUDIT_LOGS_ERROR_CODES,
  AUDIT_LOGS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-constants/admin-security-audit-logs-explorer.constants';

export const AUDIT_LOGS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: AUDIT_LOGS_MESSAGES.LIST_OK,
    data: [
      {
        id: '96000000-0000-4000-8000-000000000001',
        timestamp: '2026-12-24T10:00:00.000Z',
        action: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED',
        actor: '99999999-9999-4999-8999-999999999999',
        actorRole: 'ADMIN',
        entityType: 'staff',
        entityId: '44444444-4444-4444-8444-444444444441',
        branchId: '11111111-1111-4111-8111-111111111111',
        details: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED on staff (44444444-4444-4444-8444-444444444441)',
        severity: 'HIGH',
      },
    ],
    meta: { page: 1, limit: 20, total: 1, totalPages: 1, hasNextPage: false, hasPrevPage: false },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: AUDIT_LOGS_MESSAGES.LIST_OK,
    data: [],
    meta: { page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false },
  },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, errorCode: AUDIT_LOGS_ERROR_CODES.UNAUTHENTICATED, message: AUDIT_LOGS_MESSAGES.ERR_UNAUTHENTICATED },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, errorCode: 'AUTH.FORBIDDEN', message: 'Forbidden' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, errorCode: AUDIT_LOGS_ERROR_CODES.NOT_FOUND, message: AUDIT_LOGS_MESSAGES.ERR_NOT_FOUND },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, errorCode: AUDIT_LOGS_ERROR_CODES.INVALID_RANGE, message: AUDIT_LOGS_MESSAGES.ERR_INVALID_RANGE },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, errorCode: AUDIT_LOGS_ERROR_CODES.QUERY_FAILED, message: AUDIT_LOGS_MESSAGES.ERR_QUERY_FAILED },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, errorCode: AUDIT_LOGS_ERROR_CODES.QUERY_FAILED, message: AUDIT_LOGS_MESSAGES.ERR_QUERY_FAILED },
} as const;
