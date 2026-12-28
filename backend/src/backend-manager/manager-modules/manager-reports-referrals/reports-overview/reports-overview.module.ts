// RESPONSIBILITY: Registers controllers, service, and concern-split repositories for reports-overview (Rules 0A.2, 0E).
// FLOW: ManagerReportsReferralsModule imports ReportsOverviewModule -> mounts /api/v1/manager/reports/*.

import { Module } from '@nestjs/common';

import { ManagerReportsOverviewCommandController } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-controllers/manager-reports-overview-command.controller';
import { ManagerReportsOverviewQueryController } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-controllers/manager-reports-overview-query.controller';
import { ManagerReportsOverviewFinanceRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-repositories/manager-reports-overview-finance.repository';
import { ManagerReportsOverviewOperationsRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-repositories/manager-reports-overview-operations.repository';
import { ManagerReportsOverviewQueryService } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-services/manager-reports-overview-query.service';

/** Autonomous reports-overview sub-module with zero .forRoot() calls and zero sibling imports. */
@Module({
  controllers: [
    ManagerReportsOverviewQueryController,
    ManagerReportsOverviewCommandController,
  ],
  providers: [
    ManagerReportsOverviewFinanceRepository,
    ManagerReportsOverviewOperationsRepository,
    ManagerReportsOverviewQueryService,
  ],
})
export class ReportsOverviewModule {}
