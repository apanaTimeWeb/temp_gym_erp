// RESPONSIBILITY: Registers controllers, services, and repositories for business-settings (Rules 0A.2, 0E).
// FLOW: ManagerDashboardModule imports BusinessSettingsModule -> mounts GET/PATCH /api/v1/manager/settings.

import { Module } from '@nestjs/common';

import { ManagerBusinessSettingsCommandController } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-controllers/manager-business-settings-command.controller';
import { ManagerBusinessSettingsQueryController } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-controllers/manager-business-settings-query.controller';
import { ManagerBusinessSettingsReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-read.repository';
import { ManagerBusinessSettingsWriteRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-write.repository';
import { ManagerBusinessSettingsOrchestratorService } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-services/manager-business-settings-orchestrator.service';
import { ManagerBusinessSettingsQueryService } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-services/manager-business-settings-query.service';

/** Autonomous business-settings sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerBusinessSettingsQueryController,
    ManagerBusinessSettingsCommandController,
  ],
  providers: [
    ManagerBusinessSettingsReadRepository,
    ManagerBusinessSettingsWriteRepository,
    ManagerBusinessSettingsQueryService,
    ManagerBusinessSettingsOrchestratorService,
  ],
})
export class BusinessSettingsModule {}
