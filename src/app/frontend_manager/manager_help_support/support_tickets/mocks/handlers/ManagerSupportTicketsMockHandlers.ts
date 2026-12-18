// RESPONSIBILITY: Test-only MSW handlers for Manager Support Tickets with Idempotency-Key enforcement.
import { http, HttpResponse } from 'msw';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_SUPPORT_TICKETS_API } from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';
import {
  createSupportTicketSchema,
  replySupportTicketSchema,
} from '@/app/frontend_manager/manager_help_support/support_tickets/schemas/manager_support_tickets.schemas';
import { MOCK_SUPPORT_TICKETS } from '@/app/frontend_manager/manager_help_support/support_tickets/mocks/fixtures/ManagerSupportTicketsMockData';
import type { SupportTicket, SupportTicketKPIs } from '@/app/frontend_manager/manager_help_support/support_tickets/types/manager_support_tickets.types';

let tickets: SupportTicket[] = MOCK_SUPPORT_TICKETS.map((t) => ({ ...t, messages: [...t.messages] }));
let ticketCounter = 8100;
let messageCounter = 100;
const idempotencyRecords = new Map<string, { fingerprint: string; response: Record<string, unknown> }>();

export function resetManagerSupportTicketsMockState(): void {
  tickets = MOCK_SUPPORT_TICKETS.map((t) => ({ ...t, messages: [...t.messages] }));
  ticketCounter = 8100;
  messageCounter = 100;
  idempotencyRecords.clear();
}

export const managerSupportTicketsHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const category = url.searchParams.get('category');
    const filtered = tickets.filter(
      (ticket) =>
        (!status || status === 'ALL' || ticket.status === status) &&
        (!category || category === 'ALL' || ticket.category === category),
    );
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Tickets fetched successfully',
      data: filtered,
    });
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.STATS), () => {
    const stats: SupportTicketKPIs = {
      totalTickets: tickets.length,
      openTickets: tickets.filter((t) => t.status === 'OPEN').length,
      inProgressTickets: tickets.filter((t) => t.status === 'IN_PROGRESS').length,
      resolvedTickets: tickets.filter((t) => t.status === 'RESOLVED').length,
    };
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'KPI stats retrieved',
      data: stats,
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), async ({ request }) => {
    const rawBody = await request.json();
    const key = request.headers.get('Idempotency-Key');
    const fingerprint = `CREATE:${JSON.stringify(rawBody)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fingerprint) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.CONFLICT, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused', data: null },
          { status: MANAGER_HTTP_STATUS.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response);
    }

    const body = createSupportTicketSchema.parse(rawBody);
    const now = new Date().toISOString();
    const created: SupportTicket = {
      id: `t-${ticketCounter}`,
      ticketNumber: `TICK-${ticketCounter++}`,
      subject: body.subject,
      category: body.category,
      priority: body.priority,
      status: 'OPEN',
      createdAt: now,
      updatedAt: now,
      description: body.description,
      messages: [
        {
          id: `m-${messageCounter++}`,
          senderRole: 'MANAGER',
          senderName: 'Gym Manager',
          message: body.description,
          sentAt: now,
        },
      ],
    };
    tickets = [created, ...tickets];
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Support ticket raised successfully to Admin', data: created };
    if (key) idempotencyRecords.set(key, { fingerprint, response });
    return HttpResponse.json(response);
  }),

  http.post(ManagerInfrastructureMockApiUrl(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/:ticketId/reply`), async ({ params, request }) => {
    const ticketId = String(params.ticketId);
    const rawBody = await request.json();
    const key = request.headers.get('Idempotency-Key');
    const fingerprint = `REPLY:${ticketId}:${JSON.stringify(rawBody)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fingerprint) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.CONFLICT, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused', data: null },
          { status: MANAGER_HTTP_STATUS.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response);
    }

    const body = replySupportTicketSchema.parse(rawBody);
    const index = tickets.findIndex((t) => t.id === ticketId);
    if (index === -1) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Ticket not found', data: null },
        { status: MANAGER_HTTP_STATUS.NOT_FOUND },
      );
    }
    const existingTicket = tickets[index]!;
    const now = new Date().toISOString();
    const updated: SupportTicket = {
      ...existingTicket,
      updatedAt: now,
      messages: [
        ...existingTicket.messages,
        {
          id: `m-${messageCounter++}`,
          senderRole: 'MANAGER',
          senderName: 'Gym Manager',
          message: body.message,
          sentAt: now,
        },
      ],
    };
    tickets[index] = updated;
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Reply sent to Admin', data: updated };
    if (key) idempotencyRecords.set(key, { fingerprint, response });
    return HttpResponse.json(response);
  }),
];
