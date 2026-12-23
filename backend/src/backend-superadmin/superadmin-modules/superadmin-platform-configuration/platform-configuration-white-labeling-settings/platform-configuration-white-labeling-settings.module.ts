// RESPONSIBILITY: Autonomous NestJS module for platform-configuration-white-labeling-settings (Rules 0A.1, 0I, 75).
// FLOW: SuperadminPlatformConfigurationModule -> imports leaf module (zero exports, forFeature only).

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SuperadminWhiteLabelCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-controllers/superadmin-white-labeling-settings-command.controller';
import { SuperadminWhiteLabelQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-controllers/superadmin-white-labeling-settings-query.controller';
import { PlatformCustomDomainEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/platform-custom-domain.entity';
import { SuperadminWhiteLabelReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/superadmin-white-labeling-settings-read.repository';
import { SuperadminWhiteLabelWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/superadmin-white-labeling-settings-write.repository';
import { SuperadminWhiteLabelOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-services/superadmin-white-labeling-settings-orchestrator.service';
import { SuperadminWhiteLabelQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-services/superadmin-white-labeling-settings-query.service';

/** Autonomous white-label custom domains submodule (strictly zero exports). */
@Module({
  imports: [TypeOrmModule.forFeature([PlatformCustomDomainEntity])],
  controllers: [SuperadminWhiteLabelQueryController, SuperadminWhiteLabelCommandController],
  providers: [
    SuperadminWhiteLabelReadRepository,
    SuperadminWhiteLabelWriteRepository,
    SuperadminWhiteLabelQueryService,
    SuperadminWhiteLabelOrchestratorService,
  ],
})
export class PlatformConfigurationWhiteLabelingSettingsModule {}
