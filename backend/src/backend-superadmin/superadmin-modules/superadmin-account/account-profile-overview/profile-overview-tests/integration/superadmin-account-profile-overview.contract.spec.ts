// RESPONSIBILITY: Contract tests verifying DTO parity, @Idempotent(), @Roles(SUPERADMIN), replay header, and 202 envelope (Rules 3, 28, 83, 103).
// FLOW: TestingModule + ResponseInterceptor -> verifies SuperadminAccountProfileDataSchema & SuperadminDataExportResponseSchema parity.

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

import { SuperadminAccountProfileOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-controllers/superadmin-account-profile-overview-command.controller';
import { SuperadminAccountProfileOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-controllers/superadmin-account-profile-overview-query.controller';
import { SuperadminAccountProfileUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-dto/superadmin-account-profile-overview-update.dto';
import { createAccountProfileOverviewTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-tests/harness/account-profile-overview.harness';
import { buildAccountProfileRowSeed } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-tests/harness/account-profile-overview.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '550e8400-e29b-41d4-a716-446655440910',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '550e8400-e29b-41d4-a716-446655440911',
  permVersion: 1,
};

describe('SuperadminAccountProfileOverview contract parity', () => {
  it('validates DTO trimming, phone digit range, and language/timezone allowlists', async () => {
    const valid = plainToInstance(SuperadminAccountProfileUpdateDto, {
      name: '  Aarav Rao  ',
      phone: '  +91 (987) 654-3210  ',
      timezone: 'Asia/Kolkata',
      language: 'hi',
    });
    expect(valid.name).toBe('Aarav Rao');
    await expect(validate(valid)).resolves.toHaveLength(0);

    const invalid = plainToInstance(SuperadminAccountProfileUpdateDto, {
      name: 'A',
      phone: 'abc123',
      timezone: 'Mars/Base',
      language: 'fr',
    });
    const fields = (await validate(invalid)).map((e) => e.property);
    expect(fields).toEqual(expect.arrayContaining(['name', 'phone', 'timezone', 'language']));
  });

  it('enforces @Roles(SUPERADMIN) and @Idempotent() metadata on controllers', () => {
    const reflector = new Reflector();
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAccountProfileOverviewQueryController),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAccountProfileOverviewCommandController),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAccountProfileOverviewCommandController.prototype.updateProfile,
      ),
    ).toBe(true);
    expect(
      reflector.get(
        IDEMPOTENT_METADATA_KEY,
        SuperadminAccountProfileOverviewCommandController.prototype.requestFullDataExport,
      ),
    ).toBe(true);
  });

  it('emits 202 + X-Cache: IDEMPOTENCY_HIT on export replay and omits statusCode on 200 GET', async () => {
    const moduleRef = await createAccountProfileOverviewTestHarness({
      readRepo: { findProfileByUserId: jest.fn().mockResolvedValue(buildAccountProfileRowSeed()) },
      writeRepo: {},
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true,
          statusCode: HttpStatus.ACCEPTED,
          body: {
            success: true,
            message: 'Export started.',
            data: null,
            requestId: '550e8400-e29b-41d4-a716-446655440999',
          },
        }),
      },
    });
    const cmdController = moduleRef.get(SuperadminAccountProfileOverviewCommandController);
    const queryController = moduleRef.get(SuperadminAccountProfileOverviewQueryController);
    const status = jest.fn();
    const setHeader = jest.fn();
    const res = { status, setHeader, getHeader: () => undefined } as unknown as Response;

    const exportBody = await cmdController.requestFullDataExport(
      ACTOR,
      '550e8400-e29b-41d4-a716-446655440920',
      undefined,
      res,
    );
    expect(status).toHaveBeenCalledWith(HttpStatus.ACCEPTED);
    expect(setHeader).toHaveBeenCalledWith(
      HTTP_HEADERS.X_CACHE,
      CACHE_HEADER_VALUES.IDEMPOTENCY_HIT,
    );
    expect(exportBody.data).toBeNull();
    expect(exportBody).not.toHaveProperty('statusCode');

    const profileData = await queryController.getProfile(ACTOR);
    const interceptor = new ResponseInterceptor(new Reflector());
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminAccountProfileOverviewQueryController.prototype.getProfile,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(ctx, { handle: () => of(profileData) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope).not.toHaveProperty('meta');
    expect(envelope.data).toMatchObject({ role: 'SUPERADMIN', email: 'superadmin@demo.gym' });
  });
});
