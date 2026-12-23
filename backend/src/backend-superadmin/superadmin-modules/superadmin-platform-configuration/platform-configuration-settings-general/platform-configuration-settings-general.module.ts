// RESPONSIBILITY: Autonomous NestJS module for platform-configuration-settings-general (Rules 0A.1, 0I, 75).
// FLOW: SuperadminPlatformConfigurationModule -> imports leaf module (zero exports, forFeature only).

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SuperadminSettingsGeneralCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-controllers/superadmin-settings-general-command.controller';
import { SuperadminSettingsGeneralQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-controllers/superadmin-settings-general-query.controller';
import { PlatformSettingEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/platform-setting.entity';
import { SuperadminSettingsGeneralReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/superadmin-settings-general-read.repository';
import { SuperadminSettingsGeneralWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/superadmin-settings-general-write.repository';
import { SuperadminSettingsGeneralOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-services/superadmin-settings-general-orchestrator.service';
import { SuperadminSettingsGeneralQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-services/superadmin-settings-general-query.service';

/** Autonomous platform general-settings submodule (strictly zero exports). */
@Module({
  imports: [TypeOrmModule.forFeature([PlatformSettingEntity])],
  controllers: [
    SuperadminSettingsGeneralQueryController,
    SuperadminSettingsGeneralCommandController,
  ],
  providers: [
    SuperadminSettingsGeneralReadRepository,
    SuperadminSettingsGeneralWriteRepository,
    SuperadminSettingsGeneralQueryService,
    SuperadminSettingsGeneralOrchestratorService,
  ],
})
export class PlatformConfigurationSettingsGeneralModule {}
