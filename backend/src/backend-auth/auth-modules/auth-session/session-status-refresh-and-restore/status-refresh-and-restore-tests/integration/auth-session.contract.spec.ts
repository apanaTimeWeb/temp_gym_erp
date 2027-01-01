// RESPONSIBILITY: Contract tests verifying Bearer-header refresh, malformed cookie safety, DTO trim, @Idempotent(), and strict envelope (Rules 37, 52, 101, 103).
// FLOW: TestingModule -> AuthSessionCommandController + ResponseInterceptor -> verifies AuthBackendRefreshResponseSchema parity.

import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { AuthSessionCommandController } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-controllers/auth-session-command.controller';
import { AuthSessionRefreshDto } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-dto/auth-session-refresh.dto';
import { AuthSessionRefreshRejectedException } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import {
  TEST_SESSION_CONFIG,
  createAuthSessionTestHarness,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-tests/harness/auth-session.harness';
import { buildStoredRefreshTokenSeed } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-tests/harness/auth-session.seed';

import type { Response } from 'express';

const KEY = '550e8400-e29b-41d4-a716-446655440288';

describe('AuthSession refresh contract parity', () => {
  const jwt = new JwtService();
  const signRefresh = async (): Promise<string> =>
    jwt.signAsync(
      {
        sub: '550e8400-e29b-41d4-a716-446655440110',
        deviceSessionId: '550e8400-e29b-41d4-a716-446655440211',
      },
      { secret: String(TEST_SESSION_CONFIG.JWT_REFRESH_SECRET), expiresIn: 3600 },
    );

  it('trims refreshToken DTO and marks refresh route @Idempotent()', async () => {
    const dto = plainToInstance(AuthSessionRefreshDto, {
      refreshToken: '  valid-refresh-token-1234  ',
    });
    expect(dto.refreshToken).toBe('valid-refresh-token-1234');
    await expect(validate(dto)).resolves.toHaveLength(0);

    const reflector = new Reflector();
    expect(
      reflector.get(IDEMPOTENT_METADATA_KEY, AuthSessionCommandController.prototype.refresh),
    ).toBe(true);
  });

  it('accepts Authorization: Bearer <refreshToken> with empty body (frontend_auth wire contract) and omits statusCode on 200', async () => {
    const rawToken = await signRefresh();
    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findRefreshTokenByHash: jest.fn().mockResolvedValue(buildStoredRefreshTokenSeed()),
      },
      writeRepo: { rotateRefreshToken: jest.fn().mockResolvedValue(undefined) },
    });
    const controller = moduleRef.get(AuthSessionCommandController);
    const setHeader = jest.fn();
    const res = { setHeader, getHeader: () => undefined } as unknown as Response;

    const payload = await controller.refresh(
      undefined,
      `${HTTP_HEADERS.BEARER_PREFIX}${rawToken}`,
      undefined,
      KEY,
      undefined,
      res,
    );

    const interceptor = new ResponseInterceptor(new Reflector());
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'POST', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => AuthSessionCommandController.prototype.refresh,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(ctx, { handle: () => of(payload) }),
    )) as unknown as Record<string, unknown>;

    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope).not.toHaveProperty('meta');
    expect(envelope.data).toMatchObject({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });
  });

  it('sets X-Cache: IDEMPOTENCY_HIT on replay and safely rejects malformed URL-encoded cookie', async () => {
    const rawToken = await signRefresh();
    const moduleRef = await createAuthSessionTestHarness({
      readRepo: {
        findRefreshTokenByHash: jest
          .fn()
          .mockResolvedValue(buildStoredRefreshTokenSeed({ rotatedAt: new Date() })),
      },
      writeRepo: { insertReplayRefreshToken: jest.fn().mockResolvedValue(true) },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: 200,
          body: {
            sessionId: '550e8400-e29b-41d4-a716-446655440211',
            userId: '550e8400-e29b-41d4-a716-446655440110',
          },
        }),
      },
    });
    const controller = moduleRef.get(AuthSessionCommandController);
    const setHeader = jest.fn();
    const res = { setHeader, getHeader: () => undefined } as unknown as Response;

    await controller.refresh(
      undefined,
      `${HTTP_HEADERS.BEARER_PREFIX}${rawToken}`,
      undefined,
      KEY,
      undefined,
      res,
    );
    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );

    await expect(
      controller.refresh(
        undefined,
        undefined,
        'gymsmart_refresh_token=%E0%A4%A',
        KEY,
        undefined,
        res,
      ),
    ).rejects.toThrow(AuthSessionRefreshRejectedException);
  });
});
