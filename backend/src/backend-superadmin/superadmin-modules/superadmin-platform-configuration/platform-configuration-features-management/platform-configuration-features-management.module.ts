// RESPONSIBILITY: Autonomous NestJS module for platform-configuration-features-management (Rules 0A.1, 0I, 75).
// FLOW: SuperadminPlatformConfigurationModule -> imports this leaf module (zero exports, forFeature only).

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SuperadminFeaturesManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-controllers/superadmin-features-management-command.controller';
import { SuperadminFeaturesManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-controllers/superadmin-features-management-query.controller';
import { PlatformFeatureFlagEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/platform-feature-flag.entity';
import { SuperadminFeaturesManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/superadmin-features-management-read.repository';
import { SuperadminFeaturesManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/superadmin-features-management-write.repository';
import { SuperadminFeaturesManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-services/superadmin-features-management-orchestrator.service';
import { SuperadminFeaturesManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-services/superadmin-features-management-query.service';

/** Autonomous feature-flag & canary-rollout submodule (strictly zero exports). */
@Module({
  imports: [TypeOrmModule.forFeature([PlatformFeatureFlagEntity])],
  controllers: [
    SuperadminFeaturesManagementQueryController,
    SuperadminFeaturesManagementCommandController,
  ],
  providers: [
    SuperadminFeaturesManagementReadRepository,
    SuperadminFeaturesManagementWriteRepository,
    SuperadminFeaturesManagementQueryService,
    SuperadminFeaturesManagementOrchestratorService,
  ],
})
export class PlatformConfigurationFeaturesManagementModule {}
