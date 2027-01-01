// RESPONSIBILITY: Canonical 8-state mock envelope catalog for standalone tests (Rule 101).
// FLOW: Contract tests & isolated harness consumers -> ADMIN_SETTINGS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SETTINGS_MANAGEMENT_ERROR_CODES } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';
import { createDefaultAdminSettings } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-domain/admin-settings-management.domain';

const REQ_ID = '99999999-9999-4999-8999-999999999999';

const activeSettings = createDefaultAdminSettings();
activeSettings.profile.gymName = 'Sample Gym';
activeSettings.profile.city = 'Mumbai';
activeSettings.integration.apiKey = '••••••••1234';

/** Canonical 8-state catalog verifying exact ApiSuccess / ApiFailure envelope parity. */
export const ADMIN_SETTINGS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Settings loaded successfully.',
      data: activeSettings,
      requestId: REQ_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Settings loaded successfully.',
      data: createDefaultAdminSettings(),
      requestId: REQ_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Authentication required to access gym settings.',
      data: null,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: REQ_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Verified tenant gym scope is required.',
      data: null,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
      statusCode: HttpStatus.FORBIDDEN,
      requestId: REQ_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'Requested settings resource was not found.',
      data: null,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: 'SETTINGS.RESOURCE.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: REQ_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      message: 'Two-factor authentication status is read-only on generic settings updates.',
      data: null,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.TWO_FACTOR_READ_ONLY,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: REQ_ID,
      validationErrors: [
        { field: 'general.twoFactorAuth', message: 'twoFactorAuth cannot be modified through updateSettings.' },
      ],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'Unable to load gym settings at this time.',
      data: null,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: REQ_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      message: 'Request timed out while loading settings.',
      data: null,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.REQUEST.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: REQ_ID,
    },
  },
} as const;
