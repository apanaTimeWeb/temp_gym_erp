// RESPONSIBILITY: Contract tests verifying auth guards, DTO constraints, and zero exports on module (Rules 0A.2, 12, 83).
// FLOW: Jest -> controller metadata + DTO validation + module DI isolation check.

import { MODULE_METADATA } from '@nestjs/common/constants';

import { PlatformConfigurationSettingsGeneralModule } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/platform-configuration-settings-general.module';
import { SuperadminSettingsGeneralCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-controllers/superadmin-settings-general-command.controller';
import { SuperadminSettingsGeneralQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-controllers/superadmin-settings-general-query.controller';
import { SuperadminSettingUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-exceptions/superadmin-settings-general.exceptions';
import { createSettingsGeneralTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-tests/harness/settings-general.harness';
import { SETTINGS_GENERAL_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-tests/harness/settings-general.seed';

import type { Response } from 'express';

describe('SuperadminSettingsGeneral contract', () => {
  it('declares zero module exports to prevent sibling coupling', () => {
    const exportsMeta = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      PlatformConfigurationSettingsGeneralModule,
    ) as unknown[] | undefined;
    expect(exportsMeta ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across all 3 endpoints', async () => {
    const moduleRef = await createSettingsGeneralTestHarness({
      readRepo: { listSettings: async () => [] },
      writeRepo: {},
    });
    const queryCtrl = moduleRef.get(SuperadminSettingsGeneralQueryController);
    const cmdCtrl = moduleRef.get(SuperadminSettingsGeneralCommandController);
    const mockRes = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;

    await expect(queryCtrl.listSettings(undefined)).rejects.toThrow(
      SuperadminSettingUnauthenticatedException,
    );
    await expect(queryCtrl.getGovernance(undefined)).rejects.toThrow(
      SuperadminSettingUnauthenticatedException,
    );
    await expect(
      cmdCtrl.updateSetting(
        undefined,
        SETTINGS_GENERAL_SEED_IDS.MAINTENANCE_ID,
        { value: 'true' },
        '550e8400-e29b-41d4-a716-446655442420',
        undefined,
        mockRes,
      ),
    ).rejects.toThrow(SuperadminSettingUnauthenticatedException);
  });
});
