// RESPONSIBILITY: Provides deterministic 8-state mock scenarios for offline tests and standalone harness (Rule 113 & Gate 8).
// FLOW: Unit/Contract specs & harness -> SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS -> never imported in production.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_GLOBAL_AUDIT_ERROR_CODES,
  SUPERADMIN_GLOBAL_AUDIT_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-constants/superadmin-audit-compliance-global-audit-overview.constants';

import type { GlobalAuditLogWire } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-types/superadmin-audit-compliance-global-audit-overview.types';

/** Deterministic sample audit row matching FE AuditLogSchema 1:1. */
export const MOCK_GLOBAL_AUDIT_LOG: GlobalAuditLogWire = {
  id: '88888888-8888-4888-8888-888888888801',
  timestamp: '2026-12-23T11:30:00.000Z',
  actor: 'Root Admin',
  actorRole: 'SUPERADMIN',
  actorType: 'SUPERADMIN',
  action: 'AUTH.SESSION.REVOKED',
  resource: 'auth_device_sessions',
  resourceId: 'sess-001',
  details: 'AUTH.SESSION.REVOKED on auth_device_sessions (sess-001)',
  ipAddress: '127.0.0.1',
  severity: 'CRITICAL',
};

/** Complete 8-state standalone mock scenario matrix required by Gate 8. */
export const SUPERADMIN_GLOBAL_AUDIT_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_GLOBAL_AUDIT_MESSAGES.LOADED,
      data: [MOCK_GLOBAL_AUDIT_LOG],
      meta: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      requestId: 'req-aud-active',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_GLOBAL_AUDIT_MESSAGES.LOADED,
      data: [] as GlobalAuditLogWire[],
      meta: {
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      requestId: 'req-aud-empty',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_GLOBAL_AUDIT_ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required.',
      data: null,
      requestId: 'req-aud-unauth',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      statusCode: HttpStatus.FORBIDDEN,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      message: 'Access denied for this role.',
      data: null,
      requestId: 'req-aud-forbidden',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      statusCode: HttpStatus.NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: 'SYSTEM.RESOURCE.NOT_FOUND',
      message: 'Resource not found.',
      data: null,
      requestId: 'req-aud-notfound',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      statusCode: HttpStatus.BAD_REQUEST,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: 'VALIDATION.DTO.FAILED',
      message: 'Invalid pagination limit.',
      data: null,
      validationErrors: [{ field: 'limit', message: 'limit must not be greater than 100' }],
      requestId: 'req-aud-validation',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: 'SYSTEM.INTERNAL.ERROR',
      message: 'An unexpected error occurred.',
      data: null,
      requestId: 'req-aud-500',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.UPSTREAM.TIMEOUT',
      message: 'The request timed out.',
      data: null,
      requestId: 'req-aud-timeout',
    },
  },
} as const;
