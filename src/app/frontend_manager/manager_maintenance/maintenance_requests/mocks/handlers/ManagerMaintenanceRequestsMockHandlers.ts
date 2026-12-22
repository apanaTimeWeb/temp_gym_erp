// RESPONSIBILITY: Provides MSW mock HTTP handlers with ApiResponse symmetry and idempotency replay semantics for maintenance requests tests.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { MANAGER_MAINTENANCE_REQUESTS_API } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/config/manager_maintenance_requests.url_config';
import { MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/constants/manager_maintenance_requests.constants';
import { MOCK_MAINTENANCE_TICKETS } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/mocks/fixtures/ManagerMaintenanceRequestsMockFixtures';
import { CreateMaintenanceTicketRequestSchema } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/schemas/manager_maintenance_requests.schemas';
import type { MaintenanceTicket } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/types/manager_maintenance_requests.types';

let tickets = [...MOCK_MAINTENANCE_TICKETS];
let ticketIdCounter = 1000;
const idempotencyRecords = new Map<string, { fingerprint: string; ticket: MaintenanceTicket; message: string }>();

/** Resets in-memory maintenance mock state between tests. */
export function resetManagerMaintenanceRequestsMockState(): void {
  tickets = [...MOCK_MAINTENANCE_TICKETS];
  ticketIdCounter = 1000;
  idempotencyRecords.clear();
}

export const managerMaintenanceMockHandlers = [
  http.get(MANAGER_MAINTENANCE_REQUESTS_API.BASE, async () => {
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Success',
      data: tickets,
      meta: { total: tickets.length, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
  }),

  http.post(MANAGER_MAINTENANCE_REQUESTS_API.BASE, async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const rawBody: unknown = await request.json();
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
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: existing.message,
          data: existing.ticket,
        });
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
      idempotencyRecords.set(idempotencyKey, { fingerprint, ticket: newTicket, message: 'Ticket created' });
    }
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Ticket created',
      data: newTicket,
    });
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
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: existing.message,
          data: existing.ticket,
        });
      }
    }

    const ticketIndex = tickets.findIndex((ticket) => ticket.id === id);
    if (ticketIndex === -1) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.NOT_FOUND,
          errorCode: 'NOT_FOUND',
          message: 'Not found',
          data: null,
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    const current = tickets[ticketIndex];
    if (!current) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.NOT_FOUND,
          errorCode: 'NOT_FOUND',
          message: 'Not found',
          data: null,
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    const updatedTicket: MaintenanceTicket = {
      ...current,
      status: MANAGER_MAINTENANCE_REQUESTS_STATUS_VALUES.RESOLVED,
      resolvedAt: new Date().toISOString(),
    };
    tickets[ticketIndex] = updatedTicket;
    if (idempotencyKey) {
      idempotencyRecords.set(idempotencyKey, { fingerprint, ticket: updatedTicket, message: 'Ticket resolved' });
    }
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Ticket resolved',
      data: updatedTicket,
    });
  }),
];
