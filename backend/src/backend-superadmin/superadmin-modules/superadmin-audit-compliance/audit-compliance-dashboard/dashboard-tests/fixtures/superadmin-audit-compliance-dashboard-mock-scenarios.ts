// RESPONSIBILITY: Provides deterministic 8-state mock scenarios for offline tests and standalone harness (Rule 113 & Gate 8).
// FLOW: Unit/Contract specs & harness -> SUPERADMIN_COMPLIANCE_MOCK_SCENARIOS -> never imported in production.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_COMPLIANCE_ERROR_CODES,
  SUPERADMIN_COMPLIANCE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-constants/superadmin-audit-compliance-dashboard.constants';

import type { SuperadminAuditComplianceWire } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-types/superadmin-audit-compliance-dashboard.types';

/** Deterministic sample compliance overview payload matching FE SuperadminAuditComplianceResponseSchema 1:1. */
export const MOCK_COMPLIANCE_OVERVIEW: SuperadminAuditComplianceWire = {
  summary: {
    registeredTenants: 2,
    missingTaxDetails: 1,
    documentsExpiring: 1,
    openComplianceTasks: 1,
  },
  regions: [
    { region: 'Maharashtra', registered: 1, missing: 0, taxRate: 18, status: 'READY' },
    { region: 'Karnataka', registered: 0, missing: 1, taxRate: 18, status: 'ATTENTION' },
  ],
  documents: [
    {
      tenant: 'Demo Gym',
      document: 'Subscription Contract',
      status: 'EXPIRING',
      expires: '2027-01-10',
    },
    { tenant: 'FitLife', document: 'GST Registration', status: 'VALID', expires: null },
  ],
};

/** Complete 8-state standalone mock scenario matrix required by Gate 8. */
export const SUPERADMIN_COMPLIANCE_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_COMPLIANCE_MESSAGES.LOADED,
      data: MOCK_COMPLIANCE_OVERVIEW,
      requestId: 'req-cmp-active',
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: SUPERADMIN_COMPLIANCE_MESSAGES.LOADED,
      data: {
        summary: {
          registeredTenants: 0,
          missingTaxDetails: 0,
          documentsExpiring: 0,
          openComplianceTasks: 0,
        },
        regions: [],
        documents: [],
      } as SuperadminAuditComplianceWire,
      requestId: 'req-cmp-empty',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      statusCode: HttpStatus.UNAUTHORIZED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_COMPLIANCE_ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required.',
      data: null,
      requestId: 'req-cmp-unauth',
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
      requestId: 'req-cmp-forbidden',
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
      requestId: 'req-cmp-notfound',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      statusCode: HttpStatus.BAD_REQUEST,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: 'VALIDATION.DTO.FAILED',
      message: 'Unexpected query parameter.',
      data: null,
      validationErrors: [{ field: 'extra', message: 'property extra should not exist' }],
      requestId: 'req-cmp-validation',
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
      requestId: 'req-cmp-500',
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
      requestId: 'req-cmp-timeout',
    },
  },
} as const;
