// RESPONSIBILITY: Contract tests validating DTO boundaries, auth denial, static read-all route precedence, replay headers, and 8-state envelopes.
// FLOW: Jest --runInBand -> class-validator + Reflect metadata + controllers + NOTIFICATIONS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';
import { PATH_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminNotificationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-controllers/superadmin-notifications-command.controller';
import { SuperadminNotificationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-controllers/superadmin-notifications-query.controller';
import { SuperadminNotificationsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-dto/superadmin-notifications-list-query.dto';
import { SuperadminNotificationUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-exceptions/superadmin-notifications.exceptions';
import { NOTIFICATIONS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-tests/fixtures/superadmin-notifications.mock-scenarios';
import { createNotificationsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-tests/harness/superadmin-notifications.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { ExecutionContext } from '@nestjs/common';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444441701',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555551709',
  permVersion: 1,
};

describe('communication-notifications contract & route verification', () => {
  it('validates list query DTO filters and rejects invalid type or oversized limit', async () => {
    const valid = plainToInstance(SuperadminNotificationsListQueryDto, {
      type: 'critical',
      unreadOnly: 'true',
      limit: '25',
      format: 'rag',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid.type).toBe('CRITICAL');
    expect(valid.unreadOnly).toBe(true);

    const bad = plainToInstance(SuperadminNotificationsListQueryDto, {
      type: 'FATAL',
      unreadOnly: 'maybe',
      limit: 500,
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(3);
  });

  it('declares static read-all route BEFORE dynamic :id/read route to prevent shadowing', () => {
    const proto = SuperadminNotificationsCommandController.prototype;
    const methodNames = Object.getOwnPropertyNames(proto).filter((n) => n !== 'constructor');
    const readAllIdx = methodNames.indexOf('markAllRead');
    const markReadIdx = methodNames.indexOf('markRead');
    expect(readAllIdx).toBeGreaterThanOrEqual(0);
    expect(markReadIdx).toBeGreaterThan(readAllIdx);
    expect(Reflect.getMetadata(PATH_METADATA, proto.markAllRead)).toBe('read-all');
    expect(Reflect.getMetadata(PATH_METADATA, proto.markRead)).toBe(':id/read');
  });

  it('rejects unauthenticated access and emits X-Cache header on idempotency replay', async () => {
    const h = createNotificationsTestHarness();
    await expect(
      h.queryController.listNotifications(undefined, { page: 1, limit: 50, format: 'json' }),
    ).rejects.toThrow(SuperadminNotificationUnauthenticatedException);
    await expect(
      h.commandController.markAllRead(undefined, undefined, undefined, {} as Response),
    ).rejects.toThrow(SuperadminNotificationUnauthenticatedException);
    await expect(
      h.commandController.markRead(
        undefined,
        '11111111-1111-4111-8111-111111111701',
        undefined,
        undefined,
        {} as Response,
      ),
    ).rejects.toThrow(SuperadminNotificationUnauthenticatedException);

    const status = jest.fn();
    const setHeader = jest.fn();
    h.idempotency.executeOnce.mockResolvedValueOnce({
      replayed: true,
      statusCode: HttpStatus.OK,
      body: {
        success: true,
        message: 'Notification marked as read.',
        data: {
          id: '11111111-1111-4111-8111-111111111701',
          title: 'Alert',
          body: 'Body',
          type: 'WARNING',
          read: true,
          createdAt: '2026-09-15T08:00:00.000Z',
        },
        requestId: '00000000-0000-4000-8000-000000001799',
      },
    });
    const res = await h.commandController.markRead(
      ACTOR,
      '11111111-1111-4111-8111-111111111701',
      '66666666-6666-4666-8666-666666661701',
      undefined,
      { status, setHeader } as unknown as Response,
    );
    expect(res.data.read).toBe(true);
    expect(status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );
  });

  it('maintains canonical 8-state offline mock scenario envelopes', () => {
    expect(NOTIFICATIONS_MOCK_SCENARIOS.success.success).toBe(true);
    expect(NOTIFICATIONS_MOCK_SCENARIOS.empty.data).toEqual([]);
    expect(NOTIFICATIONS_MOCK_SCENARIOS.validationError.validationErrors[0]?.field).toBe('type');
    expect(NOTIFICATIONS_MOCK_SCENARIOS.notFound.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(NOTIFICATIONS_MOCK_SCENARIOS.conflict.statusCode).toBe(HttpStatus.CONFLICT);
    expect(NOTIFICATIONS_MOCK_SCENARIOS.serverError.statusCode).toBe(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  });

  it('wraps GET /notifications in canonical ApiSuccess with meta and emits PII-free markdown on ?format=rag', async () => {
    const sample = {
      data: NOTIFICATIONS_MOCK_SCENARIOS.success.data,
      meta: {
        total: NOTIFICATIONS_MOCK_SCENARIOS.success.data.length,
        page: 1,
        limit: 50,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      message: NOTIFICATIONS_MOCK_SCENARIOS.success.message,
    };
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminNotificationsQueryController.prototype.listNotifications,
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
      getHandler: () => SuperadminNotificationsQueryController.prototype.listNotifications,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('# Superadmin Notifications');
    expect(String(ragOutput)).not.toContain('userId');
    expect(String(ragOutput)).not.toContain('user_id');
  });
});
