// RESPONSIBILITY: Contract tests validating messaging DTO boundaries, auth denial, replay headers, and 8-state envelopes.
// FLOW: Jest --runInBand -> class-validator + controllers + MESSAGING_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminMessagingQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-controllers/superadmin-messaging-center-query.controller';
import { SuperadminMessageCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messages-create.dto';
import { SuperadminMessagesListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messages-list-query.dto';
import { SuperadminMessageUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-exceptions/superadmin-messaging-center.exceptions';
import { MESSAGING_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-tests/fixtures/superadmin-messaging-center.mock-scenarios';
import { createMessagingTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-tests/harness/superadmin-messaging-center.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { ExecutionContext } from '@nestjs/common';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444441601',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555551609',
  permVersion: 1,
};

describe('communication-messaging-center contract & DTO verification', () => {
  it('validates list query DTO channel allowlist and rejects invalid channel or oversized limit', async () => {
    const valid = plainToInstance(SuperadminMessagesListQueryDto, {
      channel: 'in_app',
      limit: '25',
      format: 'rag',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.channel).toBe('IN_APP');

    const bad = plainToInstance(SuperadminMessagesListQueryDto, {
      channel: 'FAX',
      limit: 500,
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(2);
  });

  it('validates create DTO fields and rejects non-UUID tenantId or blank subject/body', async () => {
    const valid = plainToInstance(SuperadminMessageCreateDto, {
      tenantId: '22222222-2222-4222-8222-222222221601',
      tenantName: '  Iron Peak  ',
      channel: 'whatsapp',
      subject: '  Notice  ',
      body: '  Please check billing.  ',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.channel).toBe('WHATSAPP');
    expect(valid.subject).toBe('Notice');

    const bad = plainToInstance(SuperadminMessageCreateDto, {
      tenantId: 'not-uuid',
      tenantName: '',
      channel: 'PIGEON',
      subject: '',
      body: '',
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(5);
  });

  it('rejects unauthenticated access and sets X-Cache header on idempotency replay', async () => {
    const h = createMessagingTestHarness();
    await expect(
      h.queryController.listMessages(undefined, { page: 1, limit: 10, format: 'json' }),
    ).rejects.toThrow(SuperadminMessageUnauthenticatedException);
    await expect(h.queryController.listTenants(undefined)).rejects.toThrow(
      SuperadminMessageUnauthenticatedException,
    );
    await expect(
      h.commandController.queueMessage(
        undefined,
        {
          tenantId: '22222222-2222-4222-8222-222222221601',
          tenantName: 'Iron Peak',
          channel: 'EMAIL',
          subject: 'Hi',
          body: 'Hello',
        },
        undefined,
        undefined,
        {} as Response,
      ),
    ).rejects.toThrow(SuperadminMessageUnauthenticatedException);

    const status = jest.fn();
    const setHeader = jest.fn();
    h.idempotency.executeOnce.mockResolvedValueOnce({
      replayed: true,
      statusCode: HttpStatus.CREATED,
      body: {
        success: true,
        message: 'Message queued for delivery.',
        data: {
          id: '11111111-1111-4111-8111-111111111601',
          tenantId: '22222222-2222-4222-8222-222222221601',
          tenantName: 'Iron Peak',
          channel: 'EMAIL',
          subject: 'Hi',
          body: 'Hello',
          status: 'QUEUED',
          sentAt: null,
          scheduledAt: null,
          createdAt: '2026-12-23T10:00:00.000Z',
        },
        requestId: '00000000-0000-4000-8000-000000001699',
      },
    });
    const res = await h.commandController.queueMessage(
      ACTOR,
      {
        tenantId: '22222222-2222-4222-8222-222222221601',
        tenantName: 'Iron Peak',
        channel: 'EMAIL',
        subject: 'Hi',
        body: 'Hello',
      },
      '66666666-6666-4666-8666-666666661601',
      undefined,
      { status, setHeader } as unknown as Response,
    );
    expect(res.data.status).toBe('QUEUED');
    expect(status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );
  });

  it('maintains canonical 8-state offline mock scenario envelopes', () => {
    expect(MESSAGING_MOCK_SCENARIOS.success.success).toBe(true);
    expect(MESSAGING_MOCK_SCENARIOS.empty.data).toEqual([]);
    expect(MESSAGING_MOCK_SCENARIOS.validationError.validationErrors[0]?.field).toBe('subject');
    expect(MESSAGING_MOCK_SCENARIOS.notFound.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(MESSAGING_MOCK_SCENARIOS.conflict.statusCode).toBe(HttpStatus.CONFLICT);
    expect(MESSAGING_MOCK_SCENARIOS.serverError.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('wraps GET /messages in canonical ApiSuccess with meta and emits PII-free markdown on ?format=rag', async () => {
    const sample = {
      data: MESSAGING_MOCK_SCENARIOS.success.data,
      meta: MESSAGING_MOCK_SCENARIOS.success.meta,
      message: MESSAGING_MOCK_SCENARIOS.success.message,
    };
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminMessagingQueryController.prototype.listMessages,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.meta).toEqual(sample.meta);
    expect(envelope.data).toEqual(sample.data);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminMessagingQueryController.prototype.listMessages,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Superadmin Messaging Center');
    expect(String(ragOutput)).not.toContain('recipient');
    expect(String(ragOutput)).not.toContain('phone');
  });
});
