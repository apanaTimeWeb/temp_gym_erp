import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { z } from 'zod';

import { MANAGER_GRIEVANCE_RESOLUTION_API } from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';
import {
  GRIEVANCE_TERMINAL_STATUSES,
  MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES,
} from '@/app/frontend_manager/manager_grievances/grievance_resolution/constants/manager_grievance_resolution.constants';
import { MOCK_GRIEVANCE_TICKETS } from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/fixtures/ManagerGrievanceResolutionMockFixtures';
import { MANAGERGRIEVANCEMANAGEMENT_MOCK_SCENARIOS } from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/scenarios/ManagerGrievanceResolutionMockScenarios';
import {
  CreateGrievanceTicketSchema,
  GRIEVANCE_RESOLUTION_NOTE_MAX_LENGTH,
} from '@/app/frontend_manager/manager_grievances/grievance_resolution/schemas/manager_grievance_resolution.schemas';
import type { GrievanceTicket } from '@/app/frontend_manager/manager_grievances/grievance_resolution/types/manager_grievance_resolution.types';

const CLIENT_ABORT_STATUS_CODE = 499;
const ResolveBodySchema = z.object({
  resolutionNote: z.string().trim().min(1, 'Resolution note is required').max(GRIEVANCE_RESOLUTION_NOTE_MAX_LENGTH, 'Resolution note is too long'),
});

let tickets: GrievanceTicket[] = structuredClone(MOCK_GRIEVANCE_TICKETS);
let ticketIdCounter = 1000;
let retryScenarioAttempts = 0;
const idempotencyRecords = new Map<string, { fingerprint: string; status: number; response: Record<string, unknown> }>();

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

function matchesDateFilter(loggedAt: string, dateFilter: string): boolean {
  if (!dateFilter || dateFilter === 'all') return true;
  const ticketTime = new Date(loggedAt).getTime();
  if (Number.isNaN(ticketTime)) return false;
  const now = new Date();
  if (dateFilter === 'this_month') {
    return ticketTime >= new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }
  if (dateFilter === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
    const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
    return ticketTime >= start && ticketTime <= end;
  }
  if (dateFilter === 'this_year') {
    return ticketTime >= new Date(now.getFullYear(), 0, 1).getTime();
  }
  return true;
}

function scenarioResponse(request: Request) {
  const scenario = request.headers.get('x-manager-mock-scenario') as keyof typeof MANAGERGRIEVANCEMANAGEMENT_MOCK_SCENARIOS | null;
  if (!scenario || scenario === 'ACTIVE') return null;
  if (!MANAGERGRIEVANCEMANAGEMENT_MOCK_SCENARIOS[scenario]) return null;
  if (scenario === 'RETRY' && retryScenarioAttempts++ > 0) return null;
  if (scenario === 'EMPTY') {
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Empty result',
      data: [],
      meta: { total: 0, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
  }
  if (scenario === 'INVALID') {
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Invalid scenario payload',
      data: [{ id: 123, broken: true }],
    });
  }
  const status =
    scenario === 'RETRY'
      ? StatusCodes.SERVICE_UNAVAILABLE
      : scenario === 'TIMEOUT'
        ? StatusCodes.GATEWAY_TIMEOUT
        : MANAGERGRIEVANCEMANAGEMENT_MOCK_SCENARIOS[scenario].status;
  return HttpResponse.json(
    {
      success: false,
      requestId: crypto.randomUUID(),
      statusCode: status || CLIENT_ABORT_STATUS_CODE,
      errorCode: 'MOCK_SCENARIO_FAILURE',
      message: `Mock scenario: ${scenario}`,
      data: null,
    },
    { status: status || CLIENT_ABORT_STATUS_CODE },
  );
}

/**
 * @description Provides stateful MSW handlers with scenario simulation, query filtering, and Idempotency-Key conflict protection for grievance tests.
 * @dependencies Uses module URL config, fixtures, schemas, scenarios, and StatusCodes.
 * @edge-case Replays cached responses for matching Idempotency-Key, returns 409 CONFLICT on payload mismatch or terminal resolve, and returns 400 on malformed JSON/validation errors.
 */
export function resetManagerGrievanceResolutionMockState(): void {
  tickets = structuredClone(MOCK_GRIEVANCE_TICKETS);
  ticketIdCounter = 1000;
  retryScenarioAttempts = 0;
  idempotencyRecords.clear();
}

export const managerGrievanceMockHandlers = [
  http.get(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, async ({ request }) => {
    const scenario = scenarioResponse(request);
    if (scenario) return scenario;
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = (url.searchParams.get('status') ?? 'ALL').trim().toUpperCase();
    const category = (url.searchParams.get('category') ?? 'ALL').trim().toUpperCase();
    const dateFilter = (url.searchParams.get('date') ?? 'all').trim().toLowerCase();
    const page = parsePositiveInt(url.searchParams.get('page'), 1, 10_000);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 50, 100);

    const filtered = tickets.filter((ticket) => {
      const matchesSearch = !search
        || ticket.memberName.toLowerCase().includes(search)
        || ticket.issue.toLowerCase().includes(search);
      const matchesStatus = status === 'ALL' || ticket.status === status;
      const matchesCategory = category === 'ALL' || ticket.category === category;
      return matchesSearch && matchesStatus && matchesCategory && matchesDateFilter(ticket.loggedAt, dateFilter);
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

  http.post(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, async ({ request }) => {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.BAD_REQUEST, errorCode: 'INVALID_JSON', message: 'Invalid JSON payload.', data: null },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const key = request.headers.get('Idempotency-Key');
    const fingerprint = `CREATE:${JSON.stringify(rawBody)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fingerprint) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, data: null, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused with a different request' },
          { status: StatusCodes.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response, { status: existing.status });
    }

    const parsed = CreateGrievanceTicketSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationFailureResponse('Validation failed for grievance ticket.', parsed.error.issues);
    }
    const newTicket: GrievanceTicket = {
      id: `gt${ticketIdCounter++}`,
      memberName: parsed.data.memberName,
      category: parsed.data.category,
      issue: parsed.data.issue,
      status: MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES.OPEN,
      loggedAt: new Date().toISOString(),
    };
    tickets = [newTicket, ...tickets];
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Grievance created', data: newTicket };
    if (key) idempotencyRecords.set(key, { fingerprint, status: StatusCodes.CREATED, response });
    return HttpResponse.json(response, { status: StatusCodes.CREATED });
  }),

  http.post(`${MANAGER_GRIEVANCE_RESOLUTION_API.BASE}/:id/resolve`, async ({ params, request }) => {
    const id = String(params.id);
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.BAD_REQUEST, errorCode: 'INVALID_JSON', message: 'Invalid JSON payload.', data: null },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const key = request.headers.get('Idempotency-Key');
    const fingerprint = `RESOLVE:${id}:${JSON.stringify(rawBody)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fingerprint) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, data: null, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused with a different request' },
          { status: StatusCodes.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response, { status: existing.status });
    }

    const parsed = ResolveBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationFailureResponse('Validation failed for resolution note.', parsed.error.issues);
    }
    const ticketIndex = tickets.findIndex((ticket) => ticket.id === id);
    const current = ticketIndex >= 0 ? tickets[ticketIndex] : undefined;
    if (!current) {
      return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Not found', data: null }, { status: StatusCodes.NOT_FOUND });
    }
    if (GRIEVANCE_TERMINAL_STATUSES.includes(current.status)) {
      return HttpResponse.json(
        { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.CONFLICT, errorCode: 'GRIEVANCES.TICKET.ALREADY_CLOSED', message: 'This grievance ticket is already resolved or closed.', data: null },
        { status: StatusCodes.CONFLICT },
      );
    }
    const updatedTicket: GrievanceTicket = {
      ...current,
      status: MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES.CLOSED,
      resolvedAt: new Date().toISOString(),
      resolutionNote: parsed.data.resolutionNote,
    };
    tickets[ticketIndex] = updatedTicket;
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Grievance resolved', data: updatedTicket };
    if (key) idempotencyRecords.set(key, { fingerprint, status: StatusCodes.OK, response });
    return HttpResponse.json(response, { status: StatusCodes.OK });
  }),
];
