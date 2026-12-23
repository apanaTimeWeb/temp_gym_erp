// RESPONSIBILITY: Contract tests verifying AuthLogin DTO transforms, strict ResponseInterceptor envelope, and replay headers (Rules 37, 101, 103).
// FLOW: TestingModule -> ResponseInterceptor + ValidationPipe -> verifies AuthBackendLoginResponseSchema parity & X-Cache header.

import { ExecutionContext, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { AuthLoginCommandController } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-controllers/auth-login-command.controller';
import { AuthLoginCredentialsDto } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-dto/auth-login-credentials.dto';
import { AuthLoginCryptoService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-crypto.service';
import { createAuthLoginTestHarness } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-tests/harness/auth-login.harness';
import { buildAuthLoginHarnessUser } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-tests/harness/auth-login.seed';

import type { Response } from 'express';

const KEY = '550e8400-e29b-41d4-a716-446655440188';

describe('AuthLogin contract parity', () => {
  it('trims padded email while preserving password whitespace and enforces min length 6', async () => {
    const valid = plainToInstance(AuthLoginCredentialsDto, {
      email: '  owner@demo.gym  ',
      password: '  pass  ',
    });
    expect(valid.email).toBe('owner@demo.gym');
    expect(valid.password).toBe('  pass  ');
    await expect(validate(valid)).resolves.toHaveLength(0);

    const shortPwd = plainToInstance(AuthLoginCredentialsDto, {
      email: 'owner@demo.gym',
      password: '12345',
    });
    const errors = await validate(shortPwd);
    expect(errors.map((e) => e.property)).toContain('password');
  });

  it('decorates login handler with @Idempotent() metadata', () => {
    const reflector = new Reflector();
    expect(reflector.get(IDEMPOTENT_METADATA_KEY, AuthLoginCommandController.prototype.login)).toBe(
      true,
    );
  });

  it('sets X-Cache: IDEMPOTENCY_HIT on replay and emits strict envelope without statusCode on 200', async () => {
    const crypto = new AuthLoginCryptoService();
    const passwordHash = await crypto.hashPassword('Secret123');
    const moduleRef = await createAuthLoginTestHarness({
      readRepo: {
        findCredentialsByEmail: jest
          .fn()
          .mockResolvedValue(buildAuthLoginHarnessUser(passwordHash)),
        isSessionActive: jest.fn().mockResolvedValue(true),
      },
      writeRepo: { insertRefreshTokenForSession: jest.fn().mockResolvedValue(true) },
      lockoutService: { isLocked: jest.fn().mockResolvedValue(false) },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: HttpStatus.OK,
          body: {
            sessionId: '550e8400-e29b-41d4-a716-446655440177',
            user: {
              id: '550e8400-e29b-41d4-a716-446655440110',
              name: 'Vikram Rao',
              email: 'owner@demo.gym',
              role: 'ADMIN',
            },
          },
        }),
      },
    });
    const controller = moduleRef.get(AuthLoginCommandController);
    const setHeader = jest.fn();
    const res = { setHeader, getHeader: () => undefined } as unknown as Response;

    const payload = await controller.login(
      { email: 'owner@demo.gym', password: 'Secret123' },
      KEY,
      undefined,
      res,
    );

    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );

    const interceptor = new ResponseInterceptor(new Reflector());
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'POST', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => AuthLoginCommandController.prototype.login,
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
      user: { email: 'owner@demo.gym', role: 'ADMIN' },
    });
  });
});
