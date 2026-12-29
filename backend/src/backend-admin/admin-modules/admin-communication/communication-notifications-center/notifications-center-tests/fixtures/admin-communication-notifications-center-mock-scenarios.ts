// RESPONSIBILITY: Complete 8-state mock scenario catalog for communication-notifications-center tests.
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero E2E/Selenium).

import { HttpStatus } from '@nestjs/common';

import { NotificationSeverity } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/notification.entity';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_NOTIF_ID = '44444444-4444-4444-8444-444444444441';
export const FIXTURE_ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';
export const FIXTURE_OTHER_USER_ID = '99999999-9999-4999-8999-999999999998';
export const FIXTURE_IDEMPOTENCY_KEY = '123e4567-e89b-42d3-a456-426614174000';

export const NOTIFICATIONS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    data: [{
      id: FIXTURE_NOTIF_ID,
      title: 'Payment received',
      body: 'Invoice INV-101 paid.',
      severity: NotificationSeverity.INFO,
      read: false,
      createdAt: '2026-12-20T12:00:00.000Z',
      readAt: null,
      branchId: FIXTURE_BRANCH_ID,
      branchName: 'Main Branch',
    }],
  },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: [] },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, data: null, errorCode: 'NOTIFICATIONS.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, data: null, errorCode: 'NOTIFICATIONS.RECORD.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, data: null, errorCode: 'NOTIFICATIONS.ID.INVALID' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, data: null, errorCode: 'NOTIFICATIONS.QUERY.FAILED' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
