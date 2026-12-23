// RESPONSIBILITY: Contract tests verifying route paths, 401 actor checks, and Gate 9 mock catalog (Rule 101).
// FLOW: Isolated harness -> QueryController & CommandController -> verifies auth and route metadata.

import 'reflect-metadata';

import { SuperadminIntegrationsManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-controllers/superadmin-integrations-management-command.controller';
import { SuperadminIntegrationsManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-controllers/superadmin-integrations-management-query.controller';
import { SuperadminIntegrationUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-exceptions/superadmin-integrations-management.exceptions';
import { INTEGRATIONS_MANAGEMENT_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-tests/fixtures/superadmin-integrations-management-mock-scenarios';
import { createIntegrationsManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-tests/harness/integrations-management.harness';
import { INTEGRATIONS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-tests/harness/integrations-management.seed';

describe('SuperadminIntegrationsManagement contract', () => {
  it('exposes exact controller prefix, /keys route, and enforces 401 when actor is absent', async () => {
    expect(Reflect.getMetadata('path', SuperadminIntegrationsManagementQueryController)).toBe(
      'superadmin/integrations',
    );
    expect(
      Reflect.getMetadata(
        'path',
        SuperadminIntegrationsManagementCommandController.prototype.generateApiKey,
      ),
    ).toBe('keys');

    const ref = await createIntegrationsManagementTestHarness({ readRepo: {}, writeRepo: {} });
    await expect(
      ref.get(SuperadminIntegrationsManagementQueryController).getOverview(undefined),
    ).rejects.toThrow(SuperadminIntegrationUnauthenticatedException);
    await expect(
      ref
        .get(SuperadminIntegrationsManagementCommandController)
        .generateApiKey(
          undefined,
          { label: 'Zapier', tenantId: INTEGRATIONS_SEED_IDS.GYM_ID, scopes: ['READ'] },
          undefined,
          undefined,
          {} as never,
        ),
    ).rejects.toThrow(SuperadminIntegrationUnauthenticatedException);
  });

  it('publishes all 8 canonical Gate 9 mock scenarios', () => {
    expect(Object.keys(INTEGRATIONS_MANAGEMENT_MOCK_SCENARIOS).sort()).toEqual([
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
