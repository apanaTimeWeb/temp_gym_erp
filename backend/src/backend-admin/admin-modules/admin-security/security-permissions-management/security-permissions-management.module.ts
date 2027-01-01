// RESPONSIBILITY: Registers controllers, services, and repositories for security-permissions-management (Rules 0A.2, 0E).
// FLOW: AdminSecurityModule imports SecurityPermissionsManagementModule -> mounts /api/v1/admin/permissions/*.

import { Module } from '@nestjs/common';

import { AdminSecurityPermissionsManagementCommandController } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-controllers/admin-security-permissions-management-command.controller';
import { AdminSecurityPermissionsManagementQueryController } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-controllers/admin-security-permissions-management-query.controller';
import { AdminSecurityPermissionsManagementCatalogRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-catalog.repository';
import { AdminSecurityPermissionsManagementReadRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-read.repository';
import { AdminSecurityPermissionsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-repositories/admin-security-permissions-management-write.repository';
import { AdminSecurityPermissionsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-services/admin-security-permissions-management-orchestrator.service';
import { AdminSecurityPermissionsManagementQueryService } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-services/admin-security-permissions-management-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    AdminSecurityPermissionsManagementQueryController,
    AdminSecurityPermissionsManagementCommandController,
  ],
  providers: [
    AdminSecurityPermissionsManagementReadRepository,
    AdminSecurityPermissionsManagementWriteRepository,
    AdminSecurityPermissionsManagementCatalogRepository,
    AdminSecurityPermissionsManagementQueryService,
    AdminSecurityPermissionsManagementOrchestratorService,
  ],
})
export class SecurityPermissionsManagementModule {}
