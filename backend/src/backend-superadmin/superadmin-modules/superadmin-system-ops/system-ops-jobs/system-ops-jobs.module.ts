// RESPONSIBILITY: Autonomous NestJS module for system-ops-jobs (Rules 0A.1, 0I, 75).
// FLOW: SuperadminSystemOpsModule -> imports leaf module (zero exports, zero DDL).

import { Module } from '@nestjs/common';

import { SuperadminJobsBulkCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-bulk-command.controller';
import { SuperadminJobsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-command.controller';
import { SuperadminJobsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-query.controller';
import { SuperadminJobsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-repositories/superadmin-jobs-read.repository';
import { SuperadminJobsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-repositories/superadmin-jobs-write.repository';
import { SuperadminJobsBulkOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-bulk-orchestrator.service';
import { SuperadminJobsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-orchestrator.service';
import { SuperadminJobsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-query.service';

/** Autonomous background-jobs submodule (strictly zero exports; static routes registered before :id). */
@Module({
  controllers: [
    SuperadminJobsQueryController,
    SuperadminJobsBulkCommandController,
    SuperadminJobsCommandController,
  ],
  providers: [
    SuperadminJobsReadRepository,
    SuperadminJobsWriteRepository,
    SuperadminJobsQueryService,
    SuperadminJobsBulkOrchestratorService,
    SuperadminJobsOrchestratorService,
  ],
})
export class SystemOpsJobsModule {}
