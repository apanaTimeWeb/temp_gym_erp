// RESPONSIBILITY: Contract tests verifying zero exports on leaf & aggregator modules and 401 guards across all 6 endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SupportTicketsManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/support-tickets-management.module';
import { SuperadminSupportTicketsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-controllers/superadmin-support-tickets-command.controller';
import { SuperadminSupportTicketsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-controllers/superadmin-support-tickets-query.controller';
import { SuperadminSupportUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-exceptions/superadmin-support-tickets.exceptions';
import { SUPPORT_TICKETS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-tests/fixtures/superadmin-support-tickets-mock-scenarios';
import { createSupportTicketsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-tests/harness/support-tickets-management.harness';
import { SUPPORT_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-tests/harness/support-tickets-management.seed';

import type { ExecutionContext } from '@nestjs/common';
import type { Response } from 'express';

describe('SuperadminSupportTickets contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      SupportTicketsManagementModule,
    ) as unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across all 6 endpoints', async () => {
    const moduleRef = await createSupportTicketsTestHarness({ readRepo: {}, writeRepo: {} });
    const q = moduleRef.get(SuperadminSupportTicketsQueryController);
    const c = moduleRef.get(SuperadminSupportTicketsCommandController);
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const tid = SUPPORT_SEED_IDS.TICKET_CRITICAL_ID;
    const k = '550e8400-e29b-41d4-a716-446655442610';

    await expect(q.listTickets(undefined, { page: 1, limit: 10, format: 'json' })).rejects.toThrow(
      SuperadminSupportUnauthenticatedException,
    );
    await expect(q.getTicketById(undefined, tid)).rejects.toThrow(
      SuperadminSupportUnauthenticatedException,
    );
    await expect(c.updateTicket(undefined, tid, {}, k, undefined, res)).rejects.toThrow(
      SuperadminSupportUnauthenticatedException,
    );
    await expect(
      c.replyToTicket(undefined, tid, { replyText: 'hi' }, k, undefined, res),
    ).rejects.toThrow(SuperadminSupportUnauthenticatedException);
    await expect(c.closeTicket(undefined, tid, k, undefined, res)).rejects.toThrow(
      SuperadminSupportUnauthenticatedException,
    );
    await expect(
      c.assignTicket(undefined, tid, { assignee: 'a@b.test' }, k, undefined, res),
    ).rejects.toThrow(SuperadminSupportUnauthenticatedException);
  });

  it('wraps GET /tickets in canonical ApiSuccess with meta and emits PII-free markdown on ?format=rag', async () => {
    const items = SUPPORT_TICKETS_MOCK_SCENARIOS.ACTIVE;
    const meta = {
      total: items.length,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    };
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminSupportTicketsQueryController.prototype.listTickets,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of({ data: items, meta }) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.data).toEqual(items);
    expect(envelope.meta).toEqual(meta);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminSupportTicketsQueryController.prototype.listTickets,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of({ data: items, meta }) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(String(ragOutput)).not.toContain('reporterEmail');
    expect(String(ragOutput)).not.toContain('assigneeEmail');
  });
});
