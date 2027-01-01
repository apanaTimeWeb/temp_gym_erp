// RESPONSIBILITY: Offline unit tests covering pagination, wildcard escape, RAG PII strip, reply/assign/close, and 404 (Gate 8).
// FLOW: Jest -> support-tickets-management.harness -> query/orchestrator assertions.

import { HttpStatus } from '@nestjs/common';

import {
  PlatformSupportPriority,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';
import {
  buildTicketsPaginationMeta,
  computeResolutionMinutes,
  escapeTicketLikePattern,
  resolveNextStatusOnReply,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-domain/superadmin-support-tickets.domain';
import {
  SuperadminSupportAssigneeNotFoundException,
  SuperadminSupportInvalidPayloadException,
  SuperadminSupportTicketNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-exceptions/superadmin-support-tickets.exceptions';
import {
  mapTicketDetailToRag,
  mapTicketsListToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-mappers/superadmin-support-tickets-rag.mapper';
import { SuperadminSupportTicketsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-orchestrator.service';
import { SuperadminSupportTicketsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-query.service';
import { createSupportTicketsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-tests/harness/support-tickets-management.harness';
import {
  buildSupportTicketSeed,
  SUPPORT_SEED_IDS,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-tests/harness/support-tickets-management.seed';

describe('SuperadminSupportTickets unit', () => {
  it('strips reporter/assignee emails from RAG markdown and computes pagination safely', async () => {
    const ticket = buildSupportTicketSeed({
      gymName: 'Peak | Gym',
      reporterEmail: 'private@ironpeak.test',
      assigneeEmail: 'agent@gymsmart.test',
      priority: PlatformSupportPriority.CRITICAL,
    });
    const moduleRef = await createSupportTicketsTestHarness({
      readRepo: { listTickets: async () => ({ items: [ticket], total: 1 }) },
      writeRepo: {},
    });
    const querySvc = moduleRef.get(SuperadminSupportTicketsQueryService);
    const { items, meta } = await querySvc.listTickets({ page: 1, limit: 10, format: 'json' });

    const listRag = mapTicketsListToRag(items);
    const detailRag = mapTicketDetailToRag(items[0]!);

    expect(meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    expect(buildTicketsPaginationMeta(0, 1, 10).totalPages).toBe(1);
    expect(escapeTicketLikePattern('100%_a\\b')).toBe('100\\%\\_a\\\\b');
    expect(listRag).toContain('Peak \\| Gym');
    expect(listRag).not.toContain('private@ironpeak.test');
    expect(detailRag).not.toContain('agent@gymsmart.test');
    expect(computeResolutionMinutes('2026-12-23T08:00:00Z', new Date('2026-12-23T09:30:00Z'))).toBe(
      90,
    );
    expect(resolveNextStatusOnReply(PlatformSupportStatus.CLOSED, undefined)).toBe(
      PlatformSupportStatus.CLOSED,
    );
  });

  it('appends reply message and handles missing ticket/assignee with 404', async () => {
    const insertMessage = jest.fn(async () => 'msg-uuid-1');
    const updateTicket = jest.fn(async () => undefined);
    const recordEventAndAudit = jest.fn(async () => undefined);
    const moduleRef = await createSupportTicketsTestHarness({
      readRepo: {
        findActiveById: async () =>
          buildSupportTicketSeed({ status: PlatformSupportStatus.IN_PROGRESS }),
        listMessages: async () => [],
        findActiveUserByAssignee: async () => null,
      },
      writeRepo: {
        lockActiveById: async (_m, id) =>
          id === SUPPORT_SEED_IDS.TICKET_CRITICAL_ID
            ? {
                id,
                gym_id: SUPPORT_SEED_IDS.GYM_ID,
                subject: 'Critical outage',
                description: 'Details',
                priority: PlatformSupportPriority.CRITICAL,
                status: PlatformSupportStatus.OPEN,
                created_at: '2026-12-23T08:00:00Z',
                resolved_at: null,
                first_response_at: null,
              }
            : null,
        insertMessage,
        updateTicket,
        recordEventAndAudit,
      },
    });
    const orch = moduleRef.get(SuperadminSupportTicketsOrchestratorService);

    const res = await orch.replyToTicket(
      SUPPORT_SEED_IDS.TICKET_CRITICAL_ID,
      { replyText: 'Investigating now' },
      '550e8400-e29b-41d4-a716-446655442601',
    );
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(insertMessage).toHaveBeenCalledTimes(1);
    expect(recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(recordEventAndAudit.mock.calls)).not.toContain('Investigating now');

    await expect(
      orch.assignTicket(
        SUPPORT_SEED_IDS.TICKET_CRITICAL_ID,
        { assignee: 'nobody@gymsmart.test' },
        '550e8400-e29b-41d4-a716-446655442602',
      ),
    ).rejects.toThrow(SuperadminSupportAssigneeNotFoundException);

    await expect(
      orch.closeTicket(
        '99000000-0000-4000-8000-000000002699',
        '550e8400-e29b-41d4-a716-446655442603',
      ),
    ).rejects.toThrow(SuperadminSupportTicketNotFoundException);
  });

  it('rejects empty/blank updates, short-circuits no-op updates & repeat closes, and clears resolvedAt on reopen', async () => {
    const updateTicket = jest.fn(async () => undefined);
    const recordEventAndAudit = jest.fn(async () => undefined);
    const lockActiveById = jest.fn();
    const moduleRef = await createSupportTicketsTestHarness({
      readRepo: {
        findActiveById: async () => buildSupportTicketSeed({ status: PlatformSupportStatus.OPEN }),
        listMessages: async () => [],
      },
      writeRepo: { lockActiveById, updateTicket, recordEventAndAudit },
    });
    const orch = moduleRef.get(SuperadminSupportTicketsOrchestratorService);

    await expect(orch.updateTicket(SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, {}, '550e8400-e29b-41d4-a716-446655442611')).rejects.toThrow(SuperadminSupportInvalidPayloadException);
    await expect(orch.updateTicket(SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, { subject: '   ' }, '550e8400-e29b-41d4-a716-446655442612')).rejects.toThrow(SuperadminSupportInvalidPayloadException);

    lockActiveById.mockResolvedValueOnce({
      id: SUPPORT_SEED_IDS.TICKET_CRITICAL_ID,
      gym_id: SUPPORT_SEED_IDS.GYM_ID,
      subject: 'Same',
      description: 'Desc',
      priority: PlatformSupportPriority.HIGH,
      status: PlatformSupportStatus.WAITING,
      created_at: '2026-12-23T08:00:00Z',
      resolved_at: null,
      first_response_at: null,
    });
    await orch.updateTicket(SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, { status: PlatformSupportStatus.WAITING }, '550e8400-e29b-41d4-a716-446655442613');
    expect(updateTicket).not.toHaveBeenCalled();
    expect(recordEventAndAudit).not.toHaveBeenCalled();

    lockActiveById.mockResolvedValueOnce({
      id: SUPPORT_SEED_IDS.TICKET_CRITICAL_ID,
      gym_id: SUPPORT_SEED_IDS.GYM_ID,
      subject: 'Same',
      description: 'Desc',
      priority: PlatformSupportPriority.HIGH,
      status: PlatformSupportStatus.RESOLVED,
      created_at: '2026-12-23T08:00:00Z',
      resolved_at: '2026-12-23T09:00:00Z',
      first_response_at: null,
    });
    await orch.updateTicket(SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, { status: PlatformSupportStatus.OPEN }, '550e8400-e29b-41d4-a716-446655442614');
    expect(updateTicket).toHaveBeenCalledWith(expect.anything(), SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, expect.objectContaining({ status: PlatformSupportStatus.OPEN, resolvedAt: null, resolutionTimeMinutes: null }));

    updateTicket.mockClear();
    recordEventAndAudit.mockClear();
    lockActiveById.mockResolvedValueOnce({
      id: SUPPORT_SEED_IDS.TICKET_CRITICAL_ID,
      gym_id: SUPPORT_SEED_IDS.GYM_ID,
      subject: 'Same',
      description: 'Desc',
      priority: PlatformSupportPriority.HIGH,
      status: PlatformSupportStatus.CLOSED,
      created_at: '2026-12-23T08:00:00Z',
      resolved_at: '2026-12-23T09:00:00Z',
      first_response_at: null,
    });
    await orch.closeTicket(SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, '550e8400-e29b-41d4-a716-446655442615');
    expect(updateTicket).not.toHaveBeenCalled();
    expect(recordEventAndAudit).not.toHaveBeenCalled();
  });

  it('rejects blank/HTML-only replies, keeps OPEN on internal note without statusOnReply, and excludes internal notes from RAG count', async () => {
    const insertMessage = jest.fn(async () => 'msg-int-1');
    const updateTicket = jest.fn(async () => undefined);
    const lockActiveById = jest.fn().mockResolvedValue({
      id: SUPPORT_SEED_IDS.TICKET_CRITICAL_ID,
      gym_id: SUPPORT_SEED_IDS.GYM_ID,
      subject: 'Open ticket',
      description: 'Desc',
      priority: PlatformSupportPriority.HIGH,
      status: PlatformSupportStatus.OPEN,
      created_at: '2026-12-23T08:00:00Z',
      resolved_at: null,
      first_response_at: null,
    });
    const moduleRef = await createSupportTicketsTestHarness({
      readRepo: {
        findActiveById: async () => buildSupportTicketSeed({ status: PlatformSupportStatus.OPEN }),
        listMessages: async () => [],
      },
      writeRepo: { lockActiveById, insertMessage, updateTicket, recordEventAndAudit: jest.fn(async () => undefined) },
    });
    const orch = moduleRef.get(SuperadminSupportTicketsOrchestratorService);

    await expect(orch.replyToTicket(SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, { replyText: '   ' }, '550e8400-e29b-41d4-a716-446655442621')).rejects.toThrow(SuperadminSupportInvalidPayloadException);
    await expect(orch.replyToTicket(SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, { replyText: '<b></b>' }, '550e8400-e29b-41d4-a716-446655442622')).rejects.toThrow(SuperadminSupportInvalidPayloadException);

    await orch.replyToTicket(SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, { replyText: 'Internal only', isInternalNote: true }, '550e8400-e29b-41d4-a716-446655442623');
    expect(updateTicket).toHaveBeenCalledWith(expect.anything(), SUPPORT_SEED_IDS.TICKET_CRITICAL_ID, expect.objectContaining({ status: PlatformSupportStatus.OPEN, firstResponseAt: undefined }));

    const rag = mapTicketDetailToRag({
      ...buildSupportTicketSeed(),
      tenantId: SUPPORT_SEED_IDS.GYM_ID,
      messages: [
        { id: 'm1', senderId: 's1', senderName: 'SA', senderRole: 'SUPERADMIN' as never, content: 'secret', isInternalNote: true, createdAt: '2026-12-23T08:00:00Z' },
        { id: 'm2', senderId: 's1', senderName: 'SA', senderRole: 'SUPERADMIN' as never, content: 'public', isInternalNote: false, createdAt: '2026-12-23T08:01:00Z' },
      ],
    } as never);
    expect(rag).toContain('**Messages count:** 1');
    expect(rag).not.toContain('secret');
  });
});
