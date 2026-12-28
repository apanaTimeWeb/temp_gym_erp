// RESPONSIBILITY: Pure domain aggregator module for manager-inquiries-crm (Rules 0A.2, 0E).
// FLOW: BackendManagerModule -> ManagerInquiriesCrmModule -> InquiriesPipelineModule.

import { Module } from '@nestjs/common';

import { InquiriesPipelineModule } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline.module';

/** Quarantined Tier-3 domain aggregator containing zero controllers, services, or repositories directly. */
@Module({
  imports: [InquiriesPipelineModule],
})
export class ManagerInquiriesCrmModule {}
