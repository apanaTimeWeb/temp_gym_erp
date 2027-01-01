// RESPONSIBILITY: Complete 8-state mock scenario catalog for communication-notices-and-announcements tests.
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero E2E/Selenium).

import { HttpStatus } from '@nestjs/common';

import {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementStatus,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID_1 = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_BRANCH_ID_2 = '11111111-1111-4111-8111-111111111112';
export const FIXTURE_ANN_ID = '55555555-5555-4555-8555-555555555551';
export const FIXTURE_ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';
export const FIXTURE_IDEMPOTENCY_KEY = '123e4567-e89b-42d3-a456-426614174000';

export const ANNOUNCEMENTS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    data: [{
      id: FIXTURE_ANN_ID,
      title: 'Grand Opening',
      body: 'New equipment installed.',
      priority: AnnouncementPriority.HIGH,
      status: AnnouncementStatus.ACTIVE,
      audience: [AnnouncementAudience.ALL],
      gymIds: [FIXTURE_BRANCH_ID_1],
      gymNames: ['Main'],
      publishedAt: '2026-12-20T09:00:00.000Z',
      expiresAt: '2026-12-30T23:59:00.000Z',
      createdBy: 'ADMIN',
      createdAt: '2026-12-19T10:00:00.000Z',
      viewCount: 12,
      acknowledgedCount: 3,
      isPinned: true,
    }],
  },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: [] },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, data: null, errorCode: 'ANNOUNCEMENTS.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, data: null, errorCode: 'ANNOUNCEMENTS.RECORD.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, data: null, errorCode: 'ANNOUNCEMENTS.AUDIENCE.FORBIDDEN' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, data: null, errorCode: 'ANNOUNCEMENTS.MUTATION.FAILED' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
