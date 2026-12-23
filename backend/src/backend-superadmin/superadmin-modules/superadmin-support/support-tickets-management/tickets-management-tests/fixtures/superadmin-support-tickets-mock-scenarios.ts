// RESPONSIBILITY: 8-state offline mock scenario catalog for support-tickets-management tests (Gate 8).
// FLOW: Unit/contract specs -> SUPPORT_TICKETS_MOCK_SCENARIOS (never imported by production code).

import {
  PlatformSupportPriority,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';

import type { SupportTicketWire } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-types/superadmin-support-tickets.types';

/** Deterministic 8-state scenario catalog matching FE & backend contracts. */
export const SUPPORT_TICKETS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: [
    {
      id: '99000000-0000-4000-8000-000000002601',
      tenantId: '99000000-0000-4000-8000-000000002691',
      tenantName: 'Iron Peak Gym',
      subject: 'QR scanner issue',
      description: 'Entrance QR scans fail.',
      status: PlatformSupportStatus.OPEN,
      priority: PlatformSupportPriority.CRITICAL,
      messages: [],
      createdAt: '2026-12-20T10:00:00.000Z',
      lastUpdated: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
    },
  ] satisfies SupportTicketWire[],
  EMPTY: [] satisfies SupportTicketWire[],
  VALIDATION_ERROR: { statusCode: 400, errorCode: 'VALIDATION.DTO.FAILED' },
  UNAUTHORIZED: { statusCode: 401, errorCode: 'SUPPORT_TICKETS.AUTH.REQUIRED' },
  FORBIDDEN: { statusCode: 403, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: 404, errorCode: 'SUPPORT_TICKETS.TICKET.NOT_FOUND' },
  CONFLICT: { statusCode: 409, errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH' },
  SERVER_500: { statusCode: 500, errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR' },
} as const);
