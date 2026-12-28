// RESPONSIBILITY: Contract tests validating broadcast DTO boundaries, auth rejection, replay headers, and 8-state envelopes.
// FLOW: Jest --runInBand -> class-validator + controllers + BROADCASTS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminBroadcastsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-controllers/superadmin-broadcasts-query.controller';
import { SuperadminBroadcastCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-create.dto';
import { SuperadminBroadcastsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-list-query.dto';
import { SuperadminBroadcastUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions';
import { BROADCASTS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-tests/fixtures/superadmin-broadcasts-campaigns.mock-scenarios';
import { createBroadcastsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-tests/harness/superadmin-broadcasts-campaigns.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { ExecutionContext } from '@nestjs/common';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444444501',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555509',
  permVersion: 1,
};

describe('communication-broadcasts-campaigns contract & DTO verification', () => {
  it('validates list query DTO filters and rejects oversized limits or bad status', async () => {
    const valid = plainToInstance(SuperadminBroadcastsListQueryDto, {
      status: 'failed',
      limit: '25',
      format: 'rag',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.status).toBe('FAILED');
    expect(valid.format).toBe('rag');

    const bad = plainToInstance(SuperadminBroadcastsListQueryDto, {
      status: 'UNKNOWN',
      limit: 500,
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(2);
  });

  it('normalizes blank scheduledDate on create DTO and rejects non-UUID targetGymIds', async () => {
    const valid = plainToInstance(SuperadminBroadcastCreateDto, {
      title: '  Platform Update  ',
      content: 'Important announcement for gyms.',
      targetGymIds: [],
      status: 'draft',
      scheduledDate: '',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.status).toBe('DRAFT');
    expect(valid.scheduledDate).toBeUndefined();

    const bad = plainToInstance(SuperadminBroadcastCreateDto, {
      title: 'Hi',
      content: 'no',
      targetGymIds: ['not-a-uuid'],
      status: 'BAD',
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(4);
  });

  it('rejects unauthenticated access and sets X-Cache header on idempotency replay', async () => {
    const h = createBroadcastsTestHarness();
    await expect(
      h.queryController.listBroadcasts(undefined, { page: 1, limit: 10, format: 'json' }),
    ).rejects.toThrow(SuperadminBroadcastUnauthenticatedException);
    await expect(h.queryController.listTenants(undefined)).rejects.toThrow(
      SuperadminBroadcastUnauthenticatedException,
    );
    await expect(h.queryController.getRecipientCount(undefined)).rejects.toThrow(
      SuperadminBroadcastUnauthenticatedException,
    );
    await expect(
      h.commandController.deleteBroadcast(
        undefined,
        '11111111-1111-4111-8111-111111111501',
        undefined,
        undefined,
        {} as Response,
      ),
    ).rejects.toThrow(SuperadminBroadcastUnauthenticatedException);

    const status = jest.fn();
    const setHeader = jest.fn();
    h.idempotency.executeOnce.mockResolvedValueOnce({
      replayed: true,
      statusCode: HttpStatus.OK,
      body: {
        success: true,
        message: 'Broadcast deleted.',
        data: {},
        requestId: '00000000-0000-4000-8000-000000001599',
      },
    });
    const res = await h.commandController.deleteBroadcast(
      ACTOR,
      '11111111-1111-4111-8111-111111111501',
      '66666666-6666-4666-8666-666666666501',
      undefined,
      { status, setHeader } as unknown as Response,
    );
    expect(res.data).toEqual({});
    expect(status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );
  });

  it('maintains canonical 8-state offline mock scenario envelopes', () => {
    expect(BROADCASTS_MOCK_SCENARIOS.success.success).toBe(true);
    expect(BROADCASTS_MOCK_SCENARIOS.empty.data).toEqual([]);
    expect(BROADCASTS_MOCK_SCENARIOS.validationError.validationErrors[0]?.field).toBe(
      'scheduledDate',
    );
    expect(BROADCASTS_MOCK_SCENARIOS.notFound.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(BROADCASTS_MOCK_SCENARIOS.conflict.statusCode).toBe(HttpStatus.CONFLICT);
    expect(BROADCASTS_MOCK_SCENARIOS.serverError.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('wraps GET /broadcasts in canonical ApiSuccess with meta and emits PII-free markdown on ?format=rag', async () => {
    const sample = {
      data: BROADCASTS_MOCK_SCENARIOS.success.data,
      meta: BROADCASTS_MOCK_SCENARIOS.success.meta,
      message: BROADCASTS_MOCK_SCENARIOS.success.message,
    };
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminBroadcastsQueryController.prototype.listBroadcasts,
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
      getHandler: () => SuperadminBroadcastsQueryController.prototype.listBroadcasts,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Superadmin Broadcasts & Campaigns');
    expect(ragOutput).toContain('Scheduled Maintenance');
    expect(String(ragOutput)).not.toContain('phone');
    expect(String(ragOutput)).not.toContain('ownerName');
  });
});
