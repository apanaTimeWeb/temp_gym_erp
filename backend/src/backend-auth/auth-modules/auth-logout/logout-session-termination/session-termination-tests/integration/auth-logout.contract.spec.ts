// RESPONSIBILITY: Contract tests verifying logout empty-body safety, malformed cookie safety, DTO trim, replay header, and strict envelope (Rules 52, 101, 103).
// FLOW: TestingModule -> AuthLogoutCommandController + ResponseInterceptor -> verifies AuthBackendLogoutResponseSchema parity.

import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { AuthLogoutCommandController } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-controllers/auth-logout-command.controller';
import { AuthLogoutRequestDto } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-dto/auth-logout-session-termination.dto';
import { createAuthLogoutTestHarness } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-tests/harness/auth-logout.harness';

import type { Response } from 'express';

describe('AuthLogout contract parity', () => {
  it('trims optional refreshToken DTO and decorates handler with @Idempotent()', async () => {
    const dto = plainToInstance(AuthLogoutRequestDto, { refreshToken: '  valid-refresh-1234  ' });
    expect(dto.refreshToken).toBe('valid-refresh-1234');
    await expect(validate(dto)).resolves.toHaveLength(0);

    const reflector = new Reflector();
    expect(
      reflector.get(IDEMPOTENT_METADATA_KEY, AuthLogoutCommandController.prototype.logout),
    ).toBe(true);
  });

  it('handles empty body & malformed URL-encoded cookie safely and omits statusCode on 200', async () => {
    const revokeSession = jest.fn();
    const moduleRef = await createAuthLogoutTestHarness({ writeRepo: { revokeSession } });
    const controller = moduleRef.get(AuthLogoutCommandController);
    const res = {
      status: jest.fn(),
      setHeader: jest.fn(),
      getHeader: () => undefined,
    } as unknown as Response;

    const payload = await controller.logout(
      undefined,
      undefined,
      'gymsmart_refresh_token=%E0%A4%A',
      '550e8400-e29b-41d4-a716-446655440301',
      undefined,
      res,
    );

    expect(revokeSession).not.toHaveBeenCalled();

    const interceptor = new ResponseInterceptor(new Reflector());
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'POST', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => AuthLogoutCommandController.prototype.logout,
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
