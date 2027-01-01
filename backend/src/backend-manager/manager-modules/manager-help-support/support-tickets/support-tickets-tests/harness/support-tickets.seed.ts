// RESPONSIBILITY: Deterministic offline seed builders for support-tickets unit tests and harness (Gate 8).
// FLOW: Unit tests -> buildSeededSupportTickets() -> typed SupportTicketEntity rows.

import {
  BranchSupportPriority,
  BranchSupportStatus,
  SupportTicketEntity,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_TICKET_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_ACTOR_ID = '77777777-7777-4777-8777-777777777777';

/** Builds deterministic branch-scoped support ticket entities matching frontend fixture semantics. */
export function buildSeededSupportTickets(): SupportTicketEntity[] {
  const ticket = new SupportTicketEntity();
  ticket.id = HARNESS_TICKET_ID;
  ticket.gymId = HARNESS_GYM_ID;
  ticket.branchId = HARNESS_BRANCH_ID;
  ticket.ticketNumber = 'TICK-8025';
  ticket.category = 'Technical Issue';
  ticket.subject = 'SMS Gateway Balance Running Low';
  ticket.body = 'Promotional and OTP SMS gateway quota is below 500 units.';
  ticket.priority = BranchSupportPriority.URGENT;
  ticket.status = BranchSupportStatus.OPEN;
  ticket.messages = [
    {
      id: '44444444-4444-4444-8444-444444444444',
      senderRole: 'MANAGER',
      senderName: 'Gym Manager',
      message: 'Promotional and OTP SMS gateway quota is below 500 units.',
      sentAt: '2026-12-20T11:00:00.000Z',
    },
  ];
  ticket.createdById = HARNESS_ACTOR_ID;
  ticket.resolvedAt = null;
  ticket.createdAt = new Date('2026-12-20T11:00:00.000Z');
  ticket.updatedAt = new Date('2026-12-20T11:00:00.000Z');
  ticket.deletedAt = null;
  return [ticket];
}
