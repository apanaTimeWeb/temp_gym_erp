// RESPONSIBILITY: Autonomous NestJS module for system-ops-cache-management (Rules 0A.1, 0I, 75).
// FLOW: SuperadminSystemOpsModule -> imports leaf module (zero exports, zero DDL).

import { Module } from '@nestjs/common';

import { SuperadminCacheManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-controllers/superadmin-cache-management-command.controller';
import { SuperadminCacheManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-controllers/superadmin-cache-management-query.controller';
import { SuperadminCacheManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-repositories/superadmin-cache-management-read.repository';
import { SuperadminCacheManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-repositories/superadmin-cache-management-write.repository';
import { SuperadminCacheManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-services/superadmin-cache-management-orchestrator.service';
import { SuperadminCacheManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-services/superadmin-cache-management-query.service';

/** Autonomous Redis cache-management submodule (strictly zero exports). */
@Module({
  controllers: [
    SuperadminCacheManagementQueryController,
    SuperadminCacheManagementCommandController,
  ],
  providers: [
    SuperadminCacheManagementReadRepository,
    SuperadminCacheManagementWriteRepository,
    SuperadminCacheManagementQueryService,
    SuperadminCacheManagementOrchestratorService,
  ],
})
export class SystemOpsCacheManagementModule {}
