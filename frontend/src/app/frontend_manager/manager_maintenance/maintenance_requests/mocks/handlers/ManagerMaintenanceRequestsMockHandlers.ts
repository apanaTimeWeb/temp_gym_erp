// RESPONSIBILITY: Provides MSW mock HTTP handlers with ApiResponse symmetry, validation, and idempotency replay semantics for maintenance requests tests.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { MANAGER_MAINTENANCE_REQUESTS_API } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/config/manager_maintenance_requests.url_config';
import {
  MAINTENANCE_TERMINAL_STATUSES,
  MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES,
} from '@/app/frontend_manager/manager_maintenance/maintenance_requests/constants/manager_maintenance_requests.constants';
import { MOCK_MAINTENANCE_TICKETS } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/mocks/fixtures/ManagerMaintenanceRequestsMockFixtures';
import { CreateMaintenanceTicketRequestSchema } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/schemas/manager_maintenance_requests.schemas';
import type { MaintenanceTicket } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/types/manager_maintenance_requests.types';

let tickets: MaintenanceTicket[] = structuredClone(MOCK_MAINTENANCE_TICKETS);
let ticketIdCounter = 1000;
const idempotencyRecords = new Map<string, { fingerprint: string; status: number; ticket: MaintenanceTicket; message: string }>();

function parsePositiveInt(raw: string | null, fallback: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) return fallback;
  return Math.min(num, max);
}

/** Resets in-memory maintenance mock state between tests. */
export function resetManagerMaintenanceRequestsMockState(): void {
  tickets = structuredClone(MOCK_MAINTENANCE_TICKETS);
  ticketIdCounter = 1000;
  idempotencyRecords.clear();
}

export const managerMaintenanceMockHandlers = [
  http.get(MANAGER_MAINTENANCE_REQUESTS_API.BASE, async ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = (url.searchParams.get('status') ?? 'ALL').trim().toUpperCase();
    const priority = (url.searchParams.get('priority') ?? 'ALL').trim().toUpperCase();
    const page = parsePositiveInt(url.searchParams.get('page'), 1, 10_000);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 50, 100);

    const filtered = tickets.filter((ticket) => {
      const okSearch = !search
        || ticket.title.toLowerCase().includes(search)
        || ticket.equipment.toLowerCase().includes(search)
        || (ticket.assignedVendor?.toLowerCase().includes(search) ?? false);
      const okStatus = status === 'ALL' || ticket.status === status;
      const okPriority = priority === 'ALL' || ticket.priority === priority;
      return okSearch && okStatus && okPriority;
    });
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = filtered.slice((page - 1) * limit, page * limit);

    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Success',
      data: paged,
      meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
    });
  }),

  http.post(MANAGER_MAINTENANCE_REQUESTS_API.BASE, async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.BAD_REQUEST, errorCode: 'INVALID_JSON', message: 'Invalid JSON payload.', data: null },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const parsed = CreateMaintenanceTicketRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.BAD_REQUEST,
          errorCode: 'VALIDATION_ERROR',
          message: 'Validation failed',
          validationErrors: parsed.error.issues.map((issue) => ({
            field: String(issue.path[0] ?? 'root'),
            message: issue.message,
          })),
          data: null,
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }

    const body = parsed.data;
    const fingerprint = `create:${JSON.stringify(body)}`;
    if (idempotencyKey) {
      const existing = idempotencyRecords.get(idempotencyKey);
      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.CONFLICT,
              errorCode: 'IDEMPOTENCY_CONFLICT',
              message: 'Idempotency-Key reused with different payload',
              data: null,
            },
            { status: StatusCodes.CONFLICT },
          );
        }
        return HttpResponse.json(
          { success: true, requestId: crypto.randomUUID(), message: existing.message, data: existing.ticket },
          { status: existing.status },
        );
      }
    }

    const newTicket: MaintenanceTicket = {
      id: `mt${ticketIdCounter++}`,
      title: body.title,
      equipment: body.equipment,
      priority: body.priority,
      assignedVendor: body.assignedVendor,
      estimatedCost: body.estimatedCost,
      status: MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES.OPEN,
      reportedAt: new Date().toISOString(),
    };
    tickets = [newTicket, ...tickets];
    if (idempotencyKey) {
      idempotencyRecords.set(idempotencyKey, { fingerprint, status: StatusCodes.CREATED, ticket: newTicket, message: 'Ticket created' });
    }
    return HttpResponse.json(
      { success: true, requestId: crypto.randomUUID(), message: 'Ticket created', data: newTicket },
      { status: StatusCodes.CREATED },
    );
  }),

  http.post(`${MANAGER_MAINTENANCE_REQUESTS_API.BASE}/:id/resolve`, async ({ params, request }) => {
    const id = String(params.id);
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const fingerprint = `resolve:${id}`;
    if (idempotencyKey) {
      const existing = idempotencyRecords.get(idempotencyKey);
      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.CONFLICT,
              errorCode: 'IDEMPOTENCY_CONFLICT',
              message: 'Idempotency-Key reused for different ticket',
              data: null,
            },
            { status: StatusCodes.CONFLICT },
          );
        }
        return HttpResponse.json(
          { success: true, requestId: crypto.randomUUID(), message: existing.message, data: existing.ticket },
          { status: existing.status },
        );
      }
    }

    const ticketIndex = tickets.findIndex((ticket) => ticket.id === id);
    const current = ticketIndex >= 0 ? tickets[ticketIndex] : undefined;
    if (!current) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'MAINTENANCE.TICKET.NOT_FOUND', message: 'Not found', data: null },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    if (MAINTENANCE_TERMINAL_STATUSES.includes(current.status)) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, errorCode: 'MAINTENANCE.TICKET.ALREADY_RESOLVED', message: 'This maintenance ticket is already resolved, completed, or cancelled.', data: null },
        { status: StatusCodes.CONFLICT },
      );
    }
    const updatedTicket: MaintenanceTicket = {
      ...current,
      status: MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES.RESOLVED,
      resolvedAt: new Date().toISOString(),
    };
    tickets[ticketIndex] = updatedTicket;
    if (idempotencyKey) {
      idempotencyRecords.set(idempotencyKey, { fingerprint, status: StatusCodes.OK, ticket: updatedTicket, message: 'Ticket resolved' });
    }
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Ticket resolved',
      data: updatedTicket,
    });
  }),
];
