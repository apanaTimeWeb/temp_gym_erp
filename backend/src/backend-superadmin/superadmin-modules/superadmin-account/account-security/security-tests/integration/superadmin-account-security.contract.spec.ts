// RESPONSIBILITY: Contract tests verifying DTO bounds (no password trimming), @Roles(SUPERADMIN), @Idempotent(), replay header, and 8-state mocks (Rules 3, 28, 83, 103).
// FLOW: class-validator + CommandController -> verifies SuperadminAccountSecurity frontend wire parity.

import { ExecutionContext, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminAccountSecurityCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-controllers/superadmin-account-security-command.controller';
import { SuperadminAccountSecurityQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-controllers/superadmin-account-security-query.controller';
import { SuperadminAccountSecurityToggleTwoFactorDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-dto/superadmin-account-security-toggle-two-factor.dto';
import { SuperadminAccountSecurityUpdatePasswordDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-dto/superadmin-account-security-update-password.dto';
import { SUPERADMIN_ACCOUNT_SECURITY_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-tests/fixtures/superadmin-account-security-mock-scenarios';
import { createAccountSecurityTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-tests/harness/account-security.harness';
import { buildSecurityProfileSeed } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-tests/harness/account-security.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '550e8400-e29b-41d4-a716-446655440950',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '550e8400-e29b-41d4-a716-446655440951',
  permVersion: 1,
};

describe('SuperadminAccountSecurity contract parity', () => {
  it('preserves password whitespace, enforces min 8 / max 128, and validates boolean enabled flag', async () => {
    const validPwd = plainToInstance(SuperadminAccountSecurityUpdatePasswordDto, {
      currentPassword: '  oldPass  ',
      newPassword: '  newPass1  ',
    });
    expect(validPwd.currentPassword).toBe('  oldPass  ');
    expect(validPwd.newPassword).toBe('  newPass1  ');
    await expect(validate(validPwd)).resolves.toHaveLength(0);

    const shortPwd = plainToInstance(SuperadminAccountSecurityUpdatePasswordDto, {
      currentPassword: 'old',
      newPassword: 'short',
    });
    expect((await validate(shortPwd)).map((e) => e.property)).toContain('newPassword');

    const badTwoFactor = plainToInstance(SuperadminAccountSecurityToggleTwoFactorDto, {
      enabled: 'true',
      password: '',
    });
    expect((await validate(badTwoFactor)).map((e) => e.property)).toEqual(
      expect.arrayContaining(['enabled', 'password']),
    );
  });

  it('enforces @Roles(SUPERADMIN), @Idempotent() metadata, and complete 8-state mock catalog', () => {
    const reflector = new Reflector();
    expect(reflector.get(ROLES_METADATA_KEY, SuperadminAccountSecurityQueryController)).toEqual([
      UserRole.SUPERADMIN,
    ]);
    expect(reflector.get(ROLES_METADATA_KEY, SuperadminAccountSecurityCommandController)).toEqual([
      UserRole.SUPERADMIN,
    ]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAccountSecurityCommandController.prototype.updatePassword,
      ),
    ).toBe(true);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAccountSecurityCommandController.prototype.toggleTwoFactor,
      ),
    ).toBe(true);

    expect(Object.keys(SUPERADMIN_ACCOUNT_SECURITY_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('sets X-Cache: IDEMPOTENCY_HIT on replayed 2FA toggle and omits statusCode on 200 body', async () => {
    const moduleRef = await createAccountSecurityTestHarness({
      readRepo: {
        findProfileByUserId: jest
          .fn()
          .mockResolvedValue(buildSecurityProfileSeed({ mfa_enabled: false })),
      },
      writeRepo: {},
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: HttpStatus.OK,
          body: { userId: ACTOR.userId, twoFactorEnabled: false },
        }),
      },
    });
    const controller = moduleRef.get(SuperadminAccountSecurityCommandController);
    const status = jest.fn();
    const setHeader = jest.fn();
    const res = { status, setHeader } as unknown as Response;

    const body = await controller.toggleTwoFactor(
      ACTOR,
      { enabled: false, password: 'CurrentPass#1' },
      '550e8400-e29b-41d4-a716-446655440952',
      undefined,
      res,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );
    expect(body.success).toBe(true);
    expect(body.data.twoFactorEnabled).toBe(false);
    expect(body).not.toHaveProperty('statusCode');
  });

  it('returns canonical ApiSuccess on GET /security and PII-masked markdown on ?format=rag', async () => {
    const moduleRef = await createAccountSecurityTestHarness({
      readRepo: {
        findProfileByUserId: jest
          .fn()
          .mockResolvedValue(buildSecurityProfileSeed({ mfa_enabled: true })),
      },
      writeRepo: {},
    });
    const queryController = moduleRef.get(SuperadminAccountSecurityQueryController);
    const securityData = await queryController.getSecurityProfile(ACTOR);
    const res = {
      status: jest.fn(),
      setHeader: jest.fn(),
      getHeader: () => undefined,
    } as unknown as Response;

    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminAccountSecurityQueryController.prototype.getSecurityProfile,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(securityData) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope).not.toHaveProperty('meta');
    expect(envelope.data).toMatchObject({ role: 'SUPERADMIN', twoFactorEnabled: true });

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminAccountSecurityQueryController.prototype.getSecurityProfile,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(securityData) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(ragOutput).toContain('s***@demo.gym');
    expect(ragOutput).toContain('***10');
    expect(ragOutput).not.toContain('superadmin@demo.gym');
    expect(ragOutput).not.toContain('9876543210');
  });
});
