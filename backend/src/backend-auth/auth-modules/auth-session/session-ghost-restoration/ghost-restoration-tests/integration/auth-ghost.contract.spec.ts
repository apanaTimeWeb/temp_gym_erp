// RESPONSIBILITY: Contract tests verifying exit-ghost-login empty-body safety, DTO trim, X-Stub-Response, and strict envelope (Rules 81, 101, 103).
// FLOW: TestingModule -> AuthGhostCommandController + ResponseInterceptor -> verifies strict ApiSuccess<null>.

import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { AuthGhostCommandController } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-controllers/auth-ghost-command.controller';
import { AuthGhostRestoreRequestDto } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-dto/auth-session-ghost-restoration.dto';
import { createAuthGhostTestHarness } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-tests/harness/auth-ghost.harness';

import type { Response } from 'express';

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

  it('handles empty body safely, sets X-Stub-Response: true, and omits statusCode on 200', async () => {
    const moduleRef = await createAuthGhostTestHarness();
    const controller = moduleRef.get(AuthGhostCommandController);
    const setHeader = jest.fn();
    const res = { setHeader, getHeader: () => undefined } as unknown as Response;

    const payload = controller.exitGhostLogin(
      undefined,
      '550e8400-e29b-41d4-a716-446655440401',
      undefined,
      res,
    );
    expect(setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_STUB_RESPONSE, 'true');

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
    expect(envelope.data).toBeNull();
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope).not.toHaveProperty('meta');
  });
});
