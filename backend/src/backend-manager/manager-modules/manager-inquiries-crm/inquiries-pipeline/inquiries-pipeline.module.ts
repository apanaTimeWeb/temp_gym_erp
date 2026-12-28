// RESPONSIBILITY: Registers controllers, services, and repositories for inquiries-pipeline (Rules 0A.2, 0E).
// FLOW: ManagerInquiriesCrmModule imports InquiriesPipelineModule -> mounts /api/v1/manager/inquiries*.

import { Module } from '@nestjs/common';

import { ManagerInquiriesPipelineCommandController } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-controllers/manager-inquiries-pipeline-command.controller';
import { ManagerInquiriesPipelineQueryController } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-controllers/manager-inquiries-pipeline-query.controller';
import { ManagerInquiriesPipelineConversionRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-conversion.repository';
import { ManagerInquiriesPipelineReadRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-read.repository';
import { ManagerInquiriesPipelineWriteRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-write.repository';
import { ManagerInquiriesPipelineOrchestratorService } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-services/manager-inquiries-pipeline-orchestrator.service';
import { ManagerInquiriesPipelineQueryService } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-services/manager-inquiries-pipeline-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerInquiriesPipelineQueryController,
    ManagerInquiriesPipelineCommandController,
  ],
  providers: [
    ManagerInquiriesPipelineReadRepository,
    ManagerInquiriesPipelineWriteRepository,
    ManagerInquiriesPipelineConversionRepository,
    ManagerInquiriesPipelineQueryService,
    ManagerInquiriesPipelineOrchestratorService,
  ],
})
export class InquiriesPipelineModule {}
