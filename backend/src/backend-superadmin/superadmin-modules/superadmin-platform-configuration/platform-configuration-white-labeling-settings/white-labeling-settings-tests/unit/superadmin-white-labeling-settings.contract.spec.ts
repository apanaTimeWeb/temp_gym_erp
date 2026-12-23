// RESPONSIBILITY: Contract tests verifying zero module exports and 401 guards on both endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller guard assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';

import { PlatformConfigurationWhiteLabelingSettingsModule } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/platform-configuration-white-labeling-settings.module';
import { SuperadminWhiteLabelCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-controllers/superadmin-white-labeling-settings-command.controller';
import { SuperadminWhiteLabelQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-controllers/superadmin-white-labeling-settings-query.controller';
import { SuperadminWhiteLabelUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-exceptions/superadmin-white-labeling-settings.exceptions';
import { createWhiteLabelTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-tests/harness/white-labeling-settings.harness';
import { WHITE_LABEL_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-tests/harness/white-labeling-settings.seed';

import type { Response } from 'express';

describe('SuperadminWhiteLabelSettings contract', () => {
  it('declares zero module exports to prevent sibling coupling', () => {
    const exportsMeta = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      PlatformConfigurationWhiteLabelingSettingsModule,
    ) as unknown[] | undefined;
    expect(exportsMeta ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across both endpoints', async () => {
    const moduleRef = await createWhiteLabelTestHarness({
      readRepo: { listDomains: async () => [] },
      writeRepo: {},
    });
    const queryCtrl = moduleRef.get(SuperadminWhiteLabelQueryController);
    const cmdCtrl = moduleRef.get(SuperadminWhiteLabelCommandController);
    const mockRes = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;

    await expect(queryCtrl.listDomains(undefined, {})).rejects.toThrow(
      SuperadminWhiteLabelUnauthenticatedException,
    );
    await expect(
      cmdCtrl.updateDomainStatus(
        undefined,
        WHITE_LABEL_SEED_IDS.DOMAIN_PENDING_ID,
        { status: 'active' },
        '550e8400-e29b-41d4-a716-446655442510',
        undefined,
        mockRes,
      ),
    ).rejects.toThrow(SuperadminWhiteLabelUnauthenticatedException);
  });
});
