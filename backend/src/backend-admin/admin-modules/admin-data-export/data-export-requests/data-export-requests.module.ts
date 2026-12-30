// RESPONSIBILITY: Registers command controller, orchestrator, and split repositories for data-export-requests (Rules 0A.2, 0E).
// FLOW: AdminDataExportModule imports DataExportRequestsModule -> mounts POST /api/v1/admin/data-export/requests.

import { Module } from '@nestjs/common';

import { AdminDataExportRequestsCommandController } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-controllers/admin-data-export-requests-command.controller';
import { AdminDataExportRequestsQueryController } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-controllers/admin-data-export-requests-query.controller';
import { AdminDataExportRequestsReadRepository } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/admin-data-export-requests-read.repository';
import { AdminDataExportRequestsWriteRepository } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/admin-data-export-requests-write.repository';
import { AdminDataExportRequestsOrchestratorService } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-services/admin-data-export-requests-orchestrator.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [
    AdminDataExportRequestsQueryController,
    AdminDataExportRequestsCommandController,
  ],
  providers: [
    AdminDataExportRequestsReadRepository,
    AdminDataExportRequestsWriteRepository,
    AdminDataExportRequestsOrchestratorService,
  ],
})
export class DataExportRequestsModule {}
