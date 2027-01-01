// RESPONSIBILITY: Contract tests verifying real exit-ghost-login (no stub header), cookie restoration, and strict envelope (BUG-0255).
// FLOW: TestingModule -> AuthGhostCommandController + ResponseInterceptor -> verifies ApiSuccess payload.

import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { AUTH_SESSION_COOKIES } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { AuthGhostCommandController } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-controllers/auth-ghost-command.controller';
import { AuthGhostRestoreRequestDto } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-dto/auth-session-ghost-restoration.dto';
import { createAuthGhostTestHarness } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-tests/harness/auth-ghost.harness';

import type { Request, Response } from 'express';

describe('AuthGhost contract parity', () => {
  it('trims optional reason DTO and decorates handler with @Idempotent()', async () => {
    const dto = plainToInstance(AuthGhostRestoreRequestDto, { reason: '  Support done  ' });
    expect(dto.reason).toBe('Support done');
    await expect(validate(dto)).resolves.toHaveLength(0);

    const reflector = new Reflector();
    expect(
      reflector.get(IDEMPOTENT_METADATA_KEY, AuthGhostCommandController.prototype.exitGhostLogin),
    ).toBe(true);
  });

  it('restores original cookies without X-Stub-Response and wraps clean envelope', async () => {
    const { moduleRef } = await createAuthGhostTestHarness();
    const controller = moduleRef.get(AuthGhostCommandController);
    const setHeader = jest.fn();
    const cookie = jest.fn();
    const clearCookie = jest.fn();
    const req = {
      headers: {
        cookie: `${AUTH_SESSION_COOKIES.GHOST_ORIGINAL_ACCESS_TOKEN}=orig-jwt`,
      },
    } as unknown as Request;
    const res = { setHeader, cookie, clearCookie, getHeader: () => undefined } as unknown as Response;

    const payload = await controller.exitGhostLogin(
      undefined,
      '550e8400-e29b-41d4-a716-446655440401',
      undefined,
      req,
      res,
    );
    expect(setHeader).not.toHaveBeenCalledWith(HTTP_HEADERS.X_STUB_RESPONSE, 'true');
    expect(cookie).toHaveBeenCalledWith(AUTH_SESSION_COOKIES.ACCESS_TOKEN, 'orig-jwt', expect.any(Object));
    expect(clearCookie).toHaveBeenCalledWith(AUTH_SESSION_COOKIES.GHOST_ORIGINAL_ACCESS_TOKEN, expect.any(Object));

    const interceptor = new ResponseInterceptor(new Reflector());
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'POST', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => AuthGhostCommandController.prototype.exitGhostLogin,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(ctx, { handle: () => of(payload) }),
    )) as unknown as Record<string, unknown>;

    expect(envelope.success).toBe(true);
    expect((envelope.data as Record<string, unknown>).restored).toBe(true);
    expect((envelope.data as Record<string, unknown>).cookiesRestored).toBe(true);
  });
});
