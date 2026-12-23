// RESPONSIBILITY: Contract and DI integration tests for affiliates-management controllers, DTOs, guards, and 8-state mocks (Gate 8).
// FLOW: Jest -> isolated NestJS TestingModule + class-validator + Reflector metadata assertions.

import { ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { SuperadminAffiliatesManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-controllers/superadmin-affiliates-management-command.controller';
import { SuperadminAffiliatesManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-controllers/superadmin-affiliates-management-query.controller';
import { SuperadminAffiliateListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-list-query.dto';
import { SuperadminAffiliateCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-mutation.dto';
import { SuperadminAffiliateStatusDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-status.dto';
import { SuperadminAffiliatesManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-orchestrator.service';
import {
  MOCK_ACTIVE_AFFILIATE,
  SUPERADMIN_AFFILIATES_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-tests/fixtures/superadmin-affiliates-management-mock-scenarios';
import { createAffiliatesManagementTestModule } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-tests/harness/affiliates-management.harness';

import type { Response } from 'express';

describe('affiliates-management contract & DI suite', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it('compiles cleanly in an isolated TestingModule with stubbed core contracts only', async () => {
    const mod = await createAffiliatesManagementTestModule();
    expect(mod.get(SuperadminAffiliatesManagementQueryController)).toBeDefined();
    expect(mod.get(SuperadminAffiliatesManagementCommandController)).toBeDefined();
    expect(mod.get(SuperadminAffiliatesManagementOrchestratorService)).toBeDefined();
    await mod.close();
  });

  it('enforces SUPERADMIN role on both controllers and @Idempotent() on all 5 write endpoints', () => {
    const reflector = new Reflector();
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAffiliatesManagementQueryController),
    ).toEqual([UserRole.SUPERADMIN]);
    expect(
      reflector.get(ROLES_METADATA_KEY, SuperadminAffiliatesManagementCommandController),
    ).toEqual([UserRole.SUPERADMIN]);

    const proto = SuperadminAffiliatesManagementCommandController.prototype;
    for (const methodName of [
      'createAffiliate',
      'updateAffiliate',
      'updateStatus',
      'deleteAffiliate',
      'payCommission',
    ] as const) {
      expect(reflector.get(IDEMPOTENT_METADATA_KEY, proto[methodName])).toBe(true);
    }
  });

  it('rejects unknown fields, out-of-range commission rates, and unsupported statuses via ValidationPipe', async () => {
    await expect(
      pipe.transform(
        { name: 'Ok Name', email: 'ok@example.test', referralCode: 'OKCODE1', extraField: true },
        { type: 'body', metatype: SuperadminAffiliateCreateDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { name: 'Ok Name', email: 'ok@example.test', referralCode: 'OKCODE1', commissionRate: 101 },
        { type: 'body', metatype: SuperadminAffiliateCreateDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { status: 'PAUSED' },
        { type: 'body', metatype: SuperadminAffiliateStatusDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { limit: '500' },
        { type: 'query', metatype: SuperadminAffiliateListQueryDto },
      ),
    ).rejects.toThrow();
  });

  it('sets X-Cache: IDEMPOTENCY_HIT on replayed mutations and omits statusCode on 2xx envelopes', async () => {
    const setHeader = jest.fn();
    const status = jest.fn();
    const res = { setHeader, status } as unknown as Response;
    const mockOrchestrator = {
      createAffiliate: jest.fn().mockResolvedValue({
        replayed: true,
        statusCode: 201,
        body: {
          success: true,
          message: 'Affiliate created successfully',
          data: MOCK_ACTIVE_AFFILIATE,
          requestId: 'req-replay',
        },
      }),
    } as unknown as SuperadminAffiliatesManagementOrchestratorService;
    const controller = new SuperadminAffiliatesManagementCommandController(mockOrchestrator);

    const out = await controller.createAffiliate(
      {
        userId: '11111111-1111-4111-8111-111111111101',
        role: UserRole.SUPERADMIN,
        deviceSessionId: 's1',
        permVersion: 1,
      },
      { name: 'Fitness Growth', email: 'a@example.test', referralCode: 'FITGROW26' },
      '33333333-3333-4333-8333-333333333301',
      undefined,
      res,
    );

    expect(status).toHaveBeenCalledWith(201);
    expect(setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, 'IDEMPOTENCY_HIT');
    expect('statusCode' in out).toBe(false);
  });

  it('exposes complete 8-state mock catalog matching ApiSuccess/ApiFailure contracts', () => {
    const keys = Object.keys(SUPERADMIN_AFFILIATES_MOCK_SCENARIOS).sort();
    expect(keys).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect('statusCode' in SUPERADMIN_AFFILIATES_MOCK_SCENARIOS.ACTIVE.body).toBe(false);
    expect(SUPERADMIN_AFFILIATES_MOCK_SCENARIOS.EMPTY.body.meta.total).toBe(0);
    expect(SUPERADMIN_AFFILIATES_MOCK_SCENARIOS.SERVER_500.body.data).toBeNull();
  });
});
