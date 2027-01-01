// RESPONSIBILITY: Registers controllers, services, and repositories for autonomous settings-management (Rules 0A.2, 0E).
// FLOW: AdminSettingsModule imports SettingsManagementModule -> mounts settings read/write & roles-permissions endpoints.

import { Module } from '@nestjs/common';

import { AdminSettingsManagementCommandController } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-controllers/admin-settings-management-command.controller';
import { AdminSettingsManagementQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-controllers/admin-settings-management-query.controller';
import { AdminSettingsManagementReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-read.repository';
import { AdminSettingsManagementRolesReferenceRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-roles-reference.repository';
import { AdminSettingsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-write.repository';
import { AdminSettingsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-orchestrator.service';
import { AdminSettingsManagementQueryService } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-query.service';

/**
 * Autonomous NestJS sub-module for `admin-settings/settings-management`.
 * Zero `.forRoot()` calls (Rule 0E) and zero sibling business module imports (Rule 0A.2).
 */
@Module({
  controllers: [AdminSettingsManagementQueryController, AdminSettingsManagementCommandController],
  providers: [
    AdminSettingsManagementReadRepository,
    AdminSettingsManagementWriteRepository,
    AdminSettingsManagementRolesReferenceRepository,
    AdminSettingsManagementQueryService,
    AdminSettingsManagementOrchestratorService,
  ],
})
export class SettingsManagementModule {}
