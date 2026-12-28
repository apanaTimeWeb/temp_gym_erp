// RESPONSIBILITY: 8-state standalone mock scenario catalog mirroring canonical ApiResponse<T> envelope (Gate 9, Rule 103).
// FLOW: Unit/contract tests & standalone harness -> deterministic ACTIVE/EMPTY/AUTH/VALIDATION/500/TIMEOUT responses.

import { HttpStatus } from '@nestjs/common';

import {
  BUSINESS_SETTINGS_ERROR_CODES,
  BUSINESS_SETTINGS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';
import { buildDefaultBusinessSettings } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-domain/manager-business-settings.domain';

export const BUSINESS_SETTINGS_SEED_IDS = {
  GYM_ID: '11111111-1111-4111-8111-111111111111',
  BRANCH_ID: '22222222-2222-4222-8222-222222222222',
  ACTOR_ID: '33333333-3333-4333-8333-333333333333',
  REQUEST_ID: '66666666-6666-4666-8666-666666666666',
  IDEMPOTENCY_KEY: '77777777-7777-4777-8777-777777777777',
  DEVICE_SESSION_ID: '88888888-8888-4888-8888-888888888888',
} as const;

export const SAMPLE_BUSINESS_SETTINGS = {
  ...buildDefaultBusinessSettings('Asia/Kolkata'),
  gymProfile: {
    gymName: 'Sample Iron Club',
    address: '100 Main Road',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    phone: '9876543210',
    email: 'contact@example.com',
  },
};

export const BUSINESS_SETTINGS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: BUSINESS_SETTINGS_MESSAGES.FETCHED,
      data: SAMPLE_BUSINESS_SETTINGS,
      requestId: BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: BUSINESS_SETTINGS_MESSAGES.FETCHED,
      data: buildDefaultBusinessSettings('Asia/Kolkata'),
      requestId: BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Authentication is required to access business settings.',
      data: null,
      error: 'Unauthorized',
      errorCode: BUSINESS_SETTINGS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'Insufficient role permissions for business settings.',
      data: null,
      error: 'Forbidden',
      errorCode: 'AUTH.RBAC.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'Business settings resource not found.',
      data: null,
      error: 'Not Found',
      errorCode: 'SETTINGS.MANAGER.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Provided timezone is not a valid IANA timezone identifier.',
      data: null,
      error: 'Bad Request',
      errorCode: BUSINESS_SETTINGS_ERROR_CODES.INVALID_TIMEZONE,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Unable to load business settings right now.',
      data: null,
      error: 'Internal Server Error',
      errorCode: BUSINESS_SETTINGS_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Upstream request timed out while loading business settings.',
      data: null,
      error: 'Gateway Timeout',
      errorCode: 'INFRA.HTTP.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID,
    },
  },
} as const;
