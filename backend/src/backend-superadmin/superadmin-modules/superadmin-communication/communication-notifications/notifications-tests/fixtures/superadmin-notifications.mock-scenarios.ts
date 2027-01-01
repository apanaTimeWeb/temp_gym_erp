// RESPONSIBILITY: Canonical 8-state offline mock response catalog for communication-notifications (Rule 0I Gate 3).
// FLOW: Contract & offline tests -> NOTIFICATIONS_MOCK_SCENARIOS -> verifies exact FE envelope shape.

import { HttpStatus } from '@nestjs/common';

import type { NotificationWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';

const SAMPLE_NOTIFICATION: NotificationWireItem = {
  id: '99000000-0000-4000-8000-000000001701',
  title: 'System Load High',
  body: 'Database CPU utilization at 90%',
  type: 'WARNING',
  read: false,
  createdAt: '2026-12-23T08:00:00.000Z',
};

/** Standard 8-state offline mock scenario catalog matching ApiSuccess/ApiFailure envelopes. */
export const NOTIFICATIONS_MOCK_SCENARIOS = Object.freeze({
  success: {
    success: true as const,
    message: 'Notifications loaded.',
    data: [SAMPLE_NOTIFICATION],
    requestId: '00000000-0000-4000-8000-000000001791',
  },
  empty: {
    success: true as const,
    message: 'Notifications loaded.',
    data: [] as NotificationWireItem[],
    requestId: '00000000-0000-4000-8000-000000001792',
  },
  loading: {
    status: 'PENDING' as const,
    description: 'Client-side loading placeholder before HTTP 200 settles.',
  },
  validationError: {
    success: false as const,
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: 'NOTIFICATION.PAYLOAD.INVALID',
    message: 'Notification query validation failed.',
    data: null,
    validationErrors: [{ field: 'type', message: 'type must be INFO, WARNING, or CRITICAL' }],
    requestId: '00000000-0000-4000-8000-000000001793',
  },
  unauthenticated: {
    success: false as const,
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: 'NOTIFICATION.AUTH.UNAUTHENTICATED',
    message: 'Authentication required.',
    data: null,
    requestId: '00000000-0000-4000-8000-000000001794',
  },
  notFound: {
    success: false as const,
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: 'NOTIFICATION.RECORD.NOT_FOUND',
    message: 'Notification not found.',
    data: null,
    requestId: '00000000-0000-4000-8000-000000001795',
  },
  conflict: {
    success: false as const,
    statusCode: HttpStatus.CONFLICT,
    errorCode: 'NOTIFICATION.RECORD.CONFLICT',
    message: 'Idempotency key payload mismatch.',
    data: null,
    requestId: '00000000-0000-4000-8000-000000001796',
  },
  serverError: {
    success: false as const,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.INTERNAL.ERROR',
    message: 'Internal server error.',
    data: null,
    requestId: '00000000-0000-4000-8000-000000001797',
  },
} as const);
