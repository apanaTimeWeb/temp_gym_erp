import { StatusCodes } from 'http-status-codes';
import { MANAGER_GRIEVANCE_RESOLUTION_API } from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';
import { http, HttpResponse } from 'msw';
import { z } from 'zod';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES } from '@/app/frontend_manager/manager_grievances/grievance_resolution/constants/manager_grievance_resolution.constants';
import { MOCK_GRIEVANCE_TICKETS } from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/fixtures/ManagerGrievanceResolutionMockFixtures';
import { MANAGERGRIEVANCEMANAGEMENT_MOCK_SCENARIOS } from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/scenarios/ManagerGrievanceResolutionMockScenarios';
import { CreateGrievanceTicketSchema } from '@/app/frontend_manager/manager_grievances/grievance_resolution/schemas/manager_grievance_resolution.schemas';
import type { GrievanceTicket } from '@/app/frontend_manager/manager_grievances/grievance_resolution/types/manager_grievance_resolution.types';

const CLIENT_ABORT_STATUS_CODE = 499;
let tickets = [...MOCK_GRIEVANCE_TICKETS];
let ticketIdCounter = 1000;
let retryScenarioAttempts = 0;
const idempotencyRecords = new Map<string, { fingerprint: string; response: Record<string, unknown> }>();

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
 * @description Provides stateful MSW handlers with scenario simulation and Idempotency-Key conflict protection for grievance tests.
 * @dependencies Uses module URL config, fixtures, schemas, scenarios, and StatusCodes.
 * @edge-case Replays cached responses for matching Idempotency-Key and returns 409 CONFLICT when reused with a different payload.
 */
export function resetManagerGrievanceResolutionMockState(): void {
  tickets = [...MOCK_GRIEVANCE_TICKETS];
  ticketIdCounter = 1000;
  retryScenarioAttempts = 0;
  idempotencyRecords.clear();
}

export const managerGrievanceMockHandlers = [
  http.get(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, async ({ request }) => {
    const scenario = scenarioResponse(request);
    if (scenario) return scenario;
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Success',
      data: tickets,
      meta: { total: tickets.length, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
  }),

  http.post(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, async ({ request }) => {
    const rawBody = await request.json();
    const key = request.headers.get('Idempotency-Key');
    const fingerprint = `CREATE:${JSON.stringify(rawBody)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fingerprint) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.CONFLICT, data: null, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused with a different request' },
          { status: MANAGER_HTTP_STATUS.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response);
    }

    const body = CreateGrievanceTicketSchema.parse(rawBody);
    const newTicket: GrievanceTicket = {
      id: `gt${ticketIdCounter++}`,
      memberName: body.memberName,
      category: body.category,
      issue: body.issue,
      status: MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES.OPEN,
      loggedAt: new Date().toISOString(),
    };
    tickets = [newTicket, ...tickets];
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Grievance created', data: newTicket };
    if (key) idempotencyRecords.set(key, { fingerprint, response });
    return HttpResponse.json(response);
  }),

  http.post(`${MANAGER_GRIEVANCE_RESOLUTION_API.BASE}/:id/resolve`, async ({ params, request }) => {
    const id = String(params.id);
    const rawBody = await request.json();
    const key = request.headers.get('Idempotency-Key');
    const fingerprint = `RESOLVE:${id}:${JSON.stringify(rawBody)}`;
    if (key) {
      const existing = idempotencyRecords.get(key);
      if (existing && existing.fingerprint !== fingerprint) {
        return HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.CONFLICT, data: null, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused with a different request' },
          { status: MANAGER_HTTP_STATUS.CONFLICT },
        );
      }
      if (existing) return HttpResponse.json(existing.response);
    }

    const body = z.object({ resolutionNote: z.string().min(1) }).parse(rawBody);
    const ticketIndex = tickets.findIndex((ticket) => ticket.id === id);
    if (ticketIndex === -1) {
      return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Not found', data: null }, { status: MANAGER_HTTP_STATUS.NOT_FOUND });
    }
    const current = tickets[ticketIndex];
    if (!current) {
      return HttpResponse.json({ success: false, requestId: crypto.randomUUID(), statusCode: MANAGER_HTTP_STATUS.NOT_FOUND, errorCode: 'NOT_FOUND', message: 'Not found', data: null }, { status: MANAGER_HTTP_STATUS.NOT_FOUND });
    }
    const updatedTicket: GrievanceTicket = {
      ...current,
      status: MANAGER_GRIEVANCE_RESOLUTION_STATUS_VALUES.CLOSED,
      resolvedAt: new Date().toISOString(),
      resolutionNote: body.resolutionNote,
    };
    tickets[ticketIndex] = updatedTicket;
    const response = { success: true, requestId: crypto.randomUUID(), message: 'Grievance resolved', data: updatedTicket };
    if (key) idempotencyRecords.set(key, { fingerprint, response });
    return HttpResponse.json(response);
  }),
];
