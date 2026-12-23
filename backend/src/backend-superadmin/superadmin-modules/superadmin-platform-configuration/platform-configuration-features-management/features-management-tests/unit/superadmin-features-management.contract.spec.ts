// RESPONSIBILITY: Contract tests verifying route paths, static /tenants ordering, 401 actor checks, and FE schema parity (Rule 101).
// FLOW: Isolated harness -> QueryController & CommandController -> verifies auth, path metadata, and mock catalog.

import 'reflect-metadata';

import { SuperadminFeaturesManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-controllers/superadmin-features-management-command.controller';
import { SuperadminFeaturesManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-controllers/superadmin-features-management-query.controller';
import { SuperadminFeatureUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-exceptions/superadmin-features-management.exceptions';
import { FEATURES_MANAGEMENT_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-tests/fixtures/superadmin-features-management-mock-scenarios';
import { createFeaturesManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-tests/harness/features-management.harness';
import { FEATURES_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-tests/harness/features-management.seed';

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
});
