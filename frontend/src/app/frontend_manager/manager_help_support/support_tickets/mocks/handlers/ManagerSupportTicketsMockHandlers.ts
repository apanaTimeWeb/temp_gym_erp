// RESPONSIBILITY: Test-only MSW handlers for Manager Support Tickets with Idempotency-Key and error parity.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import type { z } from 'zod';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_SUPPORT_TICKETS_API } from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';
import {
  createSupportTicketSchema,
  replySupportTicketSchema,
} from '@/app/frontend_manager/manager_help_support/support_tickets/schemas/manager_support_tickets.schemas';
import { MOCK_SUPPORT_TICKETS } from '@/app/frontend_manager/manager_help_support/support_tickets/mocks/fixtures/ManagerSupportTicketsMockData';
import type { SupportTicket, SupportTicketKPIs } from '@/app/frontend_manager/manager_help_support/support_tickets/types/manager_support_tickets.types';

let tickets: SupportTicket[] = structuredClone(MOCK_SUPPORT_TICKETS);
let ticketCounter = 8100;
let messageCounter = 100;
const idempotencyRecords = new Map<string, { fingerprint: string; status: number; response: Record<string, unknown> }>();

function invalidJsonResponse() {
  return HttpResponse.json(
    { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.BAD_REQUEST, errorCode: 'INVALID_JSON', message: 'Invalid JSON payload.', data: null },
    { status: StatusCodes.BAD_REQUEST },
  );
}

function validationFailureResponse(message: string, issues: z.ZodIssue[]) {
  return HttpResponse.json(
    {
      success: false,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.BAD_REQUEST,
      errorCode: 'VALIDATION_ERROR',
      message,
      data: null,
      validationErrors: issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      })),
    },
    { status: StatusCodes.BAD_REQUEST },
  );
}

function parsePositiveInt(raw: string | null, fallback: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) return fallback;
  return Math.min(num, max);
}

export function resetManagerSupportTicketsMockState(): void {
  tickets = structuredClone(MOCK_SUPPORT_TICKETS);
  ticketCounter = 8100;
  messageCounter = 100;
  idempotencyRecords.clear();
}

export const managerSupportTicketsHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const category = url.searchParams.get('category');
    const priority = url.searchParams.get('priority');
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const page = parsePositiveInt(url.searchParams.get('page'), 1, 10_000);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 50, 100);

    const filtered = tickets.filter((ticket) => {
      const okStatus = !status || status === 'ALL' || ticket.status === status;
      const okCategory = !category || category === 'ALL' || ticket.category === category;
      const okPriority = !priority || priority === 'ALL' || ticket.priority === priority;
      const okSearch = !search
        || ticket.ticketNumber.toLowerCase().includes(search)
        || ticket.subject.toLowerCase().includes(search)
        || ticket.description.toLowerCase().includes(search)
        || ticket.category.toLowerCase().includes(search);
      return okStatus && okCategory && okPriority && okSearch;
    });
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Tickets fetched successfully',
      data: paged,
      meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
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

  http.get(ManagerInfrastructureMockApiUrl(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/:ticketId`), ({ params }) => {
    const ticketId = String(params.ticketId);
    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'SUPPORT.TICKET.NOT_FOUND', message: 'Ticket not found', data: null },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Support ticket loaded',
      data: ticket,
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_SUPPORT_TICKETS_API.TICKETS), async ({ request }) => {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return invalidJsonResponse();
    }
    const key = request.headers.get('Idempotency-Key');
    const fingerprint = `CREATE:${JSON.stringify(rawBody)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fingerprint) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused', data: null },
          { status: StatusCodes.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response, { status: existing.status });
    }

    const parsed = createSupportTicketSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationFailureResponse('Validation failed for support ticket.', parsed.error.issues);
    }
    const now = new Date().toISOString();
    const created: SupportTicket = {
      id: `t-${ticketCounter}`,
      ticketNumber: `TICK-${ticketCounter++}`,
      subject: parsed.data.subject,
      category: parsed.data.category,
      priority: parsed.data.priority,
      status: 'OPEN',
      createdAt: now,
      updatedAt: now,
      description: parsed.data.description,
      messages: [
        {
          id: `m-${messageCounter++}`,
          senderRole: 'MANAGER',
          senderName: 'Gym Manager',
          message: parsed.data.description,
          sentAt: now,
        },
      ],
    };
    tickets = [created, ...tickets];
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Support ticket raised successfully to Admin', data: created };
    if (key) idempotencyRecords.set(key, { fingerprint, status: StatusCodes.CREATED, response });
    return HttpResponse.json(response, { status: StatusCodes.CREATED });
  }),

  http.post(ManagerInfrastructureMockApiUrl(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/:ticketId/reply`), async ({ params, request }) => {
    const ticketId = String(params.ticketId);
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return invalidJsonResponse();
    }
    const key = request.headers.get('Idempotency-Key');
    const fingerprint = `REPLY:${ticketId}:${JSON.stringify(rawBody)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fingerprint) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused', data: null },
          { status: StatusCodes.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response, { status: existing.status });
    }

    const parsed = replySupportTicketSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationFailureResponse('Validation failed for ticket reply.', parsed.error.issues);
    }
    const index = tickets.findIndex((t) => t.id === ticketId);
    const existingTicket = index >= 0 ? tickets[index] : undefined;
    if (!existingTicket) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'SUPPORT.TICKET.NOT_FOUND', message: 'Ticket not found', data: null },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    if (existingTicket.status === 'CLOSED') {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, errorCode: 'SUPPORT.TICKET.CLOSED', message: 'This support ticket is closed and can no longer be modified or replied to.', data: null },
        { status: StatusCodes.CONFLICT },
      );
    }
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
          message: parsed.data.message,
          sentAt: now,
        },
      ],
    };
    tickets[index] = updated;
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Reply sent to Admin', data: updated };
    if (key) idempotencyRecords.set(key, { fingerprint, status: StatusCodes.OK, response });
    return HttpResponse.json(response, { status: StatusCodes.OK });
  }),

  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/:ticketId`), ({ params }) => {
    const ticketId = String(params.ticketId);
    const exists = tickets.some((t) => t.id === ticketId);
    if (!exists) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'SUPPORT.TICKET.NOT_FOUND', message: 'Ticket not found', data: null },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    tickets = tickets.filter((t) => t.id !== ticketId);
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Support ticket deleted successfully.',
      data: { id: ticketId },
    });
  }),
];
