// RESPONSIBILITY: Provides 8-state canonical mock fixture catalog for public-branding/branding-resolver (Rule 27 & Gate 9).
// FLOW: Consumed exclusively by local unit tests and standalone harness.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  DEFAULT_PUBLIC_BRANDING,
  PUBLIC_BRANDING_MESSAGES,
} from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-constants/public-branding-resolver.constants';

import type { CustomDomainBrandingRow } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-types/public-branding-resolver.types';

export const FIXTURE_REQUEST_ID = '66666666-6666-4666-8666-666666666666';
export const FIXTURE_GYM_ID = '77777777-7777-4777-8777-777777777777';

export const FIXTURE_DOMAIN_ROW: CustomDomainBrandingRow = {
  gym_id: FIXTURE_GYM_ID,
  domain: 'app.ironhouse.test',
  logo_url: 'https://cdn.ironhouse.test/logo.png',
  primary_color: '#12AB34',
  gym_name: 'Iron House Gym',
};

export const PUBLIC_BRANDING_MOCK_CATALOG = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: PUBLIC_BRANDING_MESSAGES.CUSTOM_RESOLVED,
      data: {
        isCustomDomain: true,
        gymId: FIXTURE_GYM_ID,
        gymName: 'Iron House Gym',
        domain: 'app.ironhouse.test',
        logoUrl: 'https://cdn.ironhouse.test/logo.png',
        primaryColor: '#12AB34',
      },
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: PUBLIC_BRANDING_MESSAGES.DEFAULT_RETURNED,
      data: DEFAULT_PUBLIC_BRANDING,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Unauthorized.',
      data: null,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: 'AUTH.TOKEN.MISSING',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Forbidden.',
      data: null,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'Not found.',
      data: null,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: 'SYSTEM.RESOURCE.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      message: 'Hostname format is invalid.',
      data: null,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: 'PUBLIC.BRANDING.INVALID_HOST',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'An unexpected error occurred.',
      data: null,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      message: 'Request timed out.',
      data: null,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
} as const;
