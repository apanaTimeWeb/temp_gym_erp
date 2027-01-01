// RESPONSIBILITY: Contract tests verifying route paths, static /tenants ordering, 401 actor checks, and FE schema parity (Rule 101).
// FLOW: Isolated harness -> QueryController & CommandController -> verifies auth, path metadata, and mock catalog.

import 'reflect-metadata';

import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminFeaturesManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-controllers/superadmin-features-management-command.controller';
import { SuperadminFeaturesManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-controllers/superadmin-features-management-query.controller';
import { SuperadminFeatureUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-exceptions/superadmin-features-management.exceptions';
import { FEATURES_MANAGEMENT_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-tests/fixtures/superadmin-features-management-mock-scenarios';
import { createFeaturesManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-tests/harness/features-management.harness';
import { FEATURES_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-tests/harness/features-management.seed';

import type { ExecutionContext } from '@nestjs/common';

describe('SuperadminFeaturesManagement contract', () => {
  it('exposes exact controller prefix, static /tenants route, and enforces 401 when actor is absent', async () => {
    expect(Reflect.getMetadata('path', SuperadminFeaturesManagementQueryController)).toBe(
      'superadmin/features',
    );
    expect(
      Reflect.getMetadata(
        'path',
        SuperadminFeaturesManagementQueryController.prototype.listTenants,
      ),
    ).toBe('tenants');
    expect(
      Reflect.getMetadata(
        'path',
        SuperadminFeaturesManagementCommandController.prototype.deleteFlag,
      ),
    ).toBe('flags/:id');

    const ref = await createFeaturesManagementTestHarness({ readRepo: {}, writeRepo: {} });
    const qCtrl = ref.get(SuperadminFeaturesManagementQueryController);
    const cCtrl = ref.get(SuperadminFeaturesManagementCommandController);
    await expect(qCtrl.getOverview(undefined)).rejects.toThrow(
      SuperadminFeatureUnauthenticatedException,
    );
    await expect(qCtrl.listTenants(undefined)).rejects.toThrow(
      SuperadminFeatureUnauthenticatedException,
    );
    await expect(
      cCtrl.deleteFlag(
        undefined,
        FEATURES_SEED_IDS.FLAG_GLOBAL_ID,
        undefined,
        undefined,
        {} as never,
      ),
    ).rejects.toThrow(SuperadminFeatureUnauthenticatedException);
  });

  it('publishes all 8 canonical Gate 9 mock scenarios', () => {
    expect(Object.keys(FEATURES_MANAGEMENT_MOCK_SCENARIOS).sort()).toEqual([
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

  it('wraps GET /features in canonical ApiSuccess and emits PII-free markdown on ?format=rag', async () => {
    const sample = FEATURES_MANAGEMENT_MOCK_SCENARIOS.ACTIVE.body.data;
    const res = { status: jest.fn(), setHeader: jest.fn(), getHeader: () => undefined };
    const interceptor = new ResponseInterceptor(new Reflector());
    const jsonCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: {} }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminFeaturesManagementQueryController.prototype.getOverview,
    } as unknown as ExecutionContext;
    const envelope = (await firstValueFrom(
      interceptor.intercept(jsonCtx, { handle: () => of(sample) }),
    )) as unknown as Record<string, unknown>;
    expect(envelope.success).toBe(true);
    expect(envelope).not.toHaveProperty('statusCode');
    expect(envelope.data).toEqual(sample);

    const ragCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', query: { format: 'rag' } }),
        getResponse: () => res,
      }),
      getHandler: () => SuperadminFeaturesManagementQueryController.prototype.getOverview,
    } as unknown as ExecutionContext;
    const ragOutput = await firstValueFrom(
      interceptor.intercept(ragCtx, { handle: () => of(sample) }),
    );
    expect(typeof ragOutput).toBe('string');
    expect(String(ragOutput)).not.toContain('ownerEmail');
    expect(String(ragOutput)).not.toContain('phone');
  });
});
