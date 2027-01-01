// RESPONSIBILITY: Standard 8-state mock scenario catalog for standalone inquiries-pipeline verification (Gate 9).
// FLOW: Unit tests & standalone harness -> canonical ACTIVE/EMPTY/UNAUTHORIZED/FORBIDDEN/NOT_FOUND/VALIDATION_ERROR/SERVER_500/TIMEOUT shapes.

import { HttpStatus } from '@nestjs/common';

import {
  INQUIRY_ERROR_CODES,
  INQUIRY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import { InquiryStatus } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';

export const INQUIRY_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: INQUIRY_MESSAGES.LIST_LOADED,
      requestId: '11111111-1111-4111-8111-111111111111',
      data: {
        inquiries: [
          {
            id: '22222222-2222-4222-8222-222222222222',
            name: 'Rahul Sharma',
            phone: '+919876543210',
            email: 'rahul.s@example.com',
            interest: 'Personal Training',
            status: InquiryStatus.NEW,
            source: 'Website',
            notes: 'Weight loss inquiry.',
            createdAt: '2026-12-20T10:00:00.000Z',
            followUpLogs: [],
          },
        ],
        total: 1,
      },
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: INQUIRY_MESSAGES.LIST_LOADED,
      requestId: '11111111-1111-4111-8111-111111111112',
      data: { inquiries: [], total: 0 },
      meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: INQUIRY_MESSAGES.ERR_UNAUTHENTICATED,
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: INQUIRY_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111113',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'Verified branch scope is required.',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'CORE.TENANT.CONTEXT_MISSING',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: '11111111-1111-4111-8111-111111111114',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: INQUIRY_MESSAGES.ERR_NOT_FOUND,
      data: null,
      error: 'NOT_FOUND',
      errorCode: INQUIRY_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
      requestId: '11111111-1111-4111-8111-111111111115',
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Validation failed. Please check the highlighted fields.',
      data: null,
      error: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: '11111111-1111-4111-8111-111111111116',
      validationErrors: [{ field: 'phone', message: 'phone must match /^\\+?[0-9]{10,15}$/' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: INQUIRY_MESSAGES.ERR_QUERY_FAILED,
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: INQUIRY_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111117',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Request timed out. Please try again.',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'CORE.REQUEST.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: '11111111-1111-4111-8111-111111111118',
    },
  },
} as const;
