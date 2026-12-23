// RESPONSIBILITY: Autonomous NestJS module for platform-configuration-integrations-management (Rules 0A.1, 0I, 75).
// FLOW: SuperadminPlatformConfigurationModule -> imports leaf module (zero exports, forFeature only).

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SuperadminIntegrationsManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-controllers/superadmin-integrations-management-command.controller';
import { SuperadminIntegrationsManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-controllers/superadmin-integrations-management-query.controller';
import { PlatformIntegrationApiKeyEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/platform-integration-api-key.entity';
import { PlatformIntegrationEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/platform-integration.entity';
import { SuperadminIntegrationsManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/superadmin-integrations-management-read.repository';
import { SuperadminIntegrationsManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/superadmin-integrations-management-write.repository';
import { SuperadminIntegrationsManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-services/superadmin-integrations-management-orchestrator.service';
import { SuperadminIntegrationsManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-services/superadmin-integrations-management-query.service';

/** Autonomous integrations & hashed developer API-key submodule (strictly zero exports). */
@Module({
  imports: [TypeOrmModule.forFeature([PlatformIntegrationEntity, PlatformIntegrationApiKeyEntity])],
  controllers: [
    SuperadminIntegrationsManagementQueryController,
    SuperadminIntegrationsManagementCommandController,
  ],
  providers: [
    SuperadminIntegrationsManagementReadRepository,
    SuperadminIntegrationsManagementWriteRepository,
    SuperadminIntegrationsManagementQueryService,
    SuperadminIntegrationsManagementOrchestratorService,
  ],
})
export class PlatformConfigurationIntegrationsManagementModule {}
