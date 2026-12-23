// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-platform-configuration (Rule 0A.2).
// FLOW: BackendSuperadminModule -> SuperadminPlatformConfigurationModule -> active config submodules (zero exports).

import { Module } from '@nestjs/common';

import { PlatformConfigurationFeaturesManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/platform-configuration-features-management.module';
import { PlatformConfigurationIntegrationsManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/platform-configuration-integrations-management.module';
import { PlatformConfigurationReleaseNotesModule } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/platform-configuration-release-notes.module';
import { PlatformConfigurationSettingsGeneralModule } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/platform-configuration-settings-general.module';
import { PlatformConfigurationWhiteLabelingSettingsModule } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/platform-configuration-white-labeling-settings.module';

/** Pure aggregator module mounting verified superadmin-platform-configuration submodules (5/5 active). */
@Module({
  imports: [
    PlatformConfigurationFeaturesManagementModule,
    PlatformConfigurationIntegrationsManagementModule,
    PlatformConfigurationReleaseNotesModule,
    PlatformConfigurationSettingsGeneralModule,
    PlatformConfigurationWhiteLabelingSettingsModule,
  ],
})
export class SuperadminPlatformConfigurationModule {}
