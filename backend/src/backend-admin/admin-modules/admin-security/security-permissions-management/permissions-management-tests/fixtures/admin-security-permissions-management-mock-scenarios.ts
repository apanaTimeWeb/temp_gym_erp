// RESPONSIBILITY: Canonical 8-state mock envelope catalog for security-permissions-management (Rule 101).
// FLOW: Contract tests & isolated harness consumers -> ADMIN_PERMISSIONS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { PERMISSIONS_ERROR_CODES } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';

const REQ_ID = '99999999-9999-4999-8999-999999999999';

/** Canonical 8-state catalog verifying exact ApiSuccess / ApiFailure envelope parity. */
export const ADMIN_PERMISSIONS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Staff permission overrides loaded successfully.',
      data: [
        {
          staffId: '11111111-1111-4111-8111-111111111111',
          staffName: 'Sample Staff',
          role: 'MANAGER' as const,
          overrides: { 'reports.export': false },
        },
      ],
      requestId: REQ_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Staff permission overrides loaded successfully.',
      data: [],
      requestId: REQ_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Authentication required to manage permissions.',
      data: null,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: PERMISSIONS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: REQ_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Administrators cannot modify or reset their own permissions.',
      data: null,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: PERMISSIONS_ERROR_CODES.SELF_MODIFICATION_FORBIDDEN,
      statusCode: HttpStatus.FORBIDDEN,
      requestId: REQ_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'Staff member was not found for this gym.',
      data: null,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: PERMISSIONS_ERROR_CODES.STAFF_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
      requestId: REQ_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      message: 'Permission is not part of the supported catalog.',
      data: null,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PERMISSIONS_ERROR_CODES.UNSUPPORTED_PERMISSION,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: REQ_ID,
      validationErrors: [
        { field: 'permission', message: 'Permission is not part of the supported catalog.' },
      ],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'Unable to load permissions data at this time.',
      data: null,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: REQ_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      message: 'Request timed out while loading permissions.',
      data: null,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.REQUEST.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: REQ_ID,
    },
  },
} as const;
