// RESPONSIBILITY: Contract verification for 8-state mock catalog, event names, ticket number format, and RAG output (Rules 50, 101, 117).
// FLOW: Jest -> pure contract assertions over mappers, domain helpers, and mock fixtures.

import { EVENT_NAME_PATTERN } from '@/core/event-registry.constants';

import { MANAGER_SUPPORT_TICKETS_EVENTS } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets-events.constants';
import {
  generateSupportTicketNumber,
  isResolvingSupportStatus,
  isSupportTicketClosed,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-domain/manager-support-tickets.domain';
import {
  mapSupportTicketDetailToRag,
  mapSupportTicketStatsToRag,
  mapSupportTicketsListToRag,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-mappers/manager-support-tickets-rag.mapper';
import { toSupportTicketWire } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-mappers/manager-support-tickets.mapper';
import {
  BranchSupportPriority,
  BranchSupportStatus,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';
import { SUPPORT_TICKET_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-tests/fixtures/manager-support-tickets-mock-scenarios';

describe('ManagerSupportTickets Contracts', () => {
  it('exposes all 8 standard mock scenario keys', () => {
    expect(Object.keys(SUPPORT_TICKET_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('uses strict 3-part SCREAMING_SNAKE_CASE event names (Rule 50)', () => {
    for (const evt of Object.values(MANAGER_SUPPORT_TICKETS_EVENTS)) {
      expect(EVENT_NAME_PATTERN.test(evt)).toBe(true);
    }
  });

  it('generates TICK-XXXXXXXX reference codes and enforces status helpers', () => {
    expect(generateSupportTicketNumber()).toMatch(/^TICK-[0-9A-F]{8}$/);
    expect(isSupportTicketClosed(BranchSupportStatus.CLOSED)).toBe(true);
    expect(isSupportTicketClosed(BranchSupportStatus.RESOLVED)).toBe(false);
    expect(isResolvingSupportStatus(BranchSupportStatus.RESOLVED)).toBe(true);
    expect(isResolvingSupportStatus(BranchSupportStatus.CLOSED)).toBe(true);
    expect(isResolvingSupportStatus(BranchSupportStatus.OPEN)).toBe(false);
  });

  it('formats RAG Markdown projections cleanly without internal UUIDs (Rule 117)', () => {
    const ticket = {
      id: '33333333-3333-4333-8333-333333333333',
      ticketNumber: 'TICK-8025',
      subject: 'SMS Gateway Balance Low',
      category: 'Technical Issue',
      priority: BranchSupportPriority.URGENT,
      status: BranchSupportStatus.OPEN,
      createdAt: '2026-12-20T11:00:00.000Z',
      updatedAt: '2026-12-20T11:00:00.000Z',
      description: 'Quota below 500 units.',
      messages: [
        {
          id: '44444444-4444-4444-8444-444444444444',
          senderRole: 'MANAGER' as const,
          senderName: 'Gym Manager',
          message: 'Quota below 500 units.',
          sentAt: '2026-12-20T11:00:00.000Z',
        },
      ],
    };
    const listMd = mapSupportTicketsListToRag([ticket]);
    const detailMd = mapSupportTicketDetailToRag(ticket);
    expect(listMd).toContain('TICK-8025');
    expect(detailMd).not.toContain('33333333-3333-4333-8333-333333333333');
    expect(detailMd).toContain('[MANAGER]');
    expect(
      mapSupportTicketStatsToRag({
        totalTickets: 3,
        openTickets: 1,
        inProgressTickets: 1,
        resolvedTickets: 1,
      }),
    ).toContain('- Total: 3');
  });

  it('guards invalid Date values safely in wire mapper without throwing RangeError', () => {
    const invalidDate = new Date('invalid');
    const wire = toSupportTicketWire({
      id: '33333333-3333-4333-8333-333333333333',
      gymId: '11111111-1111-4111-8111-111111111111',
      branchId: '22222222-2222-4222-8222-222222222222',
      ticketNumber: 'TICK-9999',
      category: 'Technical Issue',
      subject: 'Bad date test',
      description: 'Valid description for mapper guard.',
      priority: BranchSupportPriority.LOW,
      status: BranchSupportStatus.OPEN,
      messages: [],
      createdById: null,
      createdAt: invalidDate,
      updatedAt: invalidDate,
      resolvedAt: null,
    });
    expect(wire.createdAt).toBe('');
    expect(wire.updatedAt).toBe('');
  });
});
