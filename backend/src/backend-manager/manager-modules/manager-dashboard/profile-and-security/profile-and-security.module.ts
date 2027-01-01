// RESPONSIBILITY: Registers controllers, services, and repositories for profile-and-security (Rules 0A.2, 0E).
// FLOW: ManagerDashboardModule imports ProfileAndSecurityModule -> mounts GET/PATCH /api/v1/manager/profile(+/password).

import { Module } from '@nestjs/common';

import { ManagerProfileAndSecurityCommandController } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-controllers/manager-profile-and-security-command.controller';
import { ManagerProfileAndSecurityQueryController } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-controllers/manager-profile-and-security-query.controller';
import { ManagerProfileAndSecurityReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-repositories/manager-profile-and-security-read.repository';
import { ManagerProfileAndSecurityWriteRepository } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-repositories/manager-profile-and-security-write.repository';
import { ManagerProfileAndSecurityCryptoService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-crypto.service';
import { ManagerProfileAndSecurityOrchestratorService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-orchestrator.service';
import { ManagerProfileAndSecurityQueryService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-query.service';

/** Autonomous profile-and-security sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerProfileAndSecurityQueryController,
    ManagerProfileAndSecurityCommandController,
  ],
  providers: [
    ManagerProfileAndSecurityReadRepository,
    ManagerProfileAndSecurityWriteRepository,
    ManagerProfileAndSecurityCryptoService,
    ManagerProfileAndSecurityQueryService,
    ManagerProfileAndSecurityOrchestratorService,
  ],
})
export class ProfileAndSecurityModule {}
