// RESPONSIBILITY: Behavioral unit tests for support-tickets query & orchestrator flows (Rules 39, 41, 101, 106).
// FLOW: Jest -> createSupportTicketsHarness() -> verifies tenant scope, thread creation/reply, CLOSED guards, and cache bump.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  SupportTicketClosedException,
  SupportTicketInvalidIdException,
  SupportTicketNotFoundException,
  SupportTicketQueryFailedException,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-exceptions/manager-support-tickets.exceptions';
import {
  BranchSupportPriority,
  BranchSupportStatus,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';
import { createSupportTicketsHarness } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-tests/harness/support-tickets.harness';
import {
  buildSeededSupportTickets,
  HARNESS_ACTOR_ID,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_TICKET_ID,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-tests/harness/support-tickets.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: HARNESS_ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '55555555-5555-4555-8555-555555555555';

describe('ManagerSupportTickets', () => {
  it('lists paginated support tickets returning SupportTicket[] scoped to JWT gymId and branchId', async () => {
    const h = await createSupportTicketsHarness();
    const seeded = buildSeededSupportTickets();
    h.readRepo.findPaginated.mockResolvedValue({ entities: seeded, total: 1 });

    const res = await h.queryService.findAllTickets({ page: 1, limit: 50, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID, page: 1, limit: 50 }),
    );
    expect(res.data).toHaveLength(1);
    expect(res.data[0]?.ticketNumber).toBe('TICK-8025');
    expect(res.data[0]?.priority).toBe(BranchSupportPriority.URGENT);
    expect(res.data[0]?.messages).toHaveLength(1);
    expect(res.meta).toEqual({ total: 1, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false });
  });

  it('rejects invalid UUID and surfaces real DB failures instead of returning empty arrays', async () => {
    const h = await createSupportTicketsHarness();
    await expect(h.queryService.findTicketByIdOrThrow('not-a-uuid')).rejects.toThrow(SupportTicketInvalidIdException);

    h.readRepo.findPaginated.mockRejectedValue(new Error('PG connection reset'));
    await expect(h.queryService.findAllTickets({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(
      SupportTicketQueryFailedException,
    );
  });

  it('throws SupportTicketNotFoundException when ticket is absent in caller branch', async () => {
    const h = await createSupportTicketsHarness();
    h.readRepo.findById.mockResolvedValue(null);
    await expect(h.queryService.findTicketByIdOrThrow(HARNESS_TICKET_ID)).rejects.toThrow(SupportTicketNotFoundException);
  });

  it('creates ticket with initial server-attributed MANAGER message, outbox event, and cache bump', async () => {
    const h = await createSupportTicketsHarness();
    const [seeded] = buildSeededSupportTickets();
    h.writeRepo.insertSupportTicket.mockResolvedValue(HARNESS_TICKET_ID);
    h.readRepo.findById.mockResolvedValue(seeded!);

    const res = await h.orchestrator.createTicket(
      ACTOR,
      {
        subject: 'SMS Gateway Balance Running Low',
        category: 'Technical Issue',
        priority: BranchSupportPriority.URGENT,
        description: 'Promotional and OTP SMS gateway quota is below 500 units.',
      },
      IDEM_KEY,
    );

    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.messages[0]?.senderRole).toBe('MANAGER');
    expect(h.writeRepo.insertSupportTicket).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ createdById: HARNESS_ACTOR_ID, priority: BranchSupportPriority.URGENT }),
    );
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('appends replies to open tickets and blocks replies/updates to CLOSED tickets with 409', async () => {
    const h = await createSupportTicketsHarness();
    const [seeded] = buildSeededSupportTickets();
    const replied = {
      ...seeded!,
      messages: [
        ...seeded!.messages,
        { id: '99999999-9999-4999-8999-999999999999', senderRole: 'MANAGER' as const, senderName: 'Gym Manager', message: 'Any update?', sentAt: new Date().toISOString() },
      ],
    };

    h.writeRepo.lockActiveById.mockResolvedValueOnce(seeded!);
    h.writeRepo.appendMessageById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(replied);

    const res = await h.orchestrator.replyToTicket(ACTOR, HARNESS_TICKET_ID, { message: 'Any update?' }, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.messages).toHaveLength(2);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();

    const closed = { ...seeded!, status: BranchSupportStatus.CLOSED };
    h.writeRepo.lockActiveById.mockResolvedValueOnce(closed);
    await expect(
      h.orchestrator.replyToTicket(ACTOR, HARNESS_TICKET_ID, { message: 'Trying closed reply' }, IDEM_KEY),
    ).rejects.toThrow(SupportTicketClosedException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(closed);
    await expect(
      h.orchestrator.updateTicket(ACTOR, HARNESS_TICKET_ID, { priority: BranchSupportPriority.LOW }, IDEM_KEY),
    ).rejects.toThrow(SupportTicketClosedException);
  });
});
