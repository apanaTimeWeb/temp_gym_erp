// RESPONSIBILITY: Registers read-only controller, service, and repository for communications-history (Rules 0A.2, 0E).
// FLOW: ManagerCommunicationsModule imports CommunicationsHistoryModule -> mounts GET /api/v1/manager/communications/{campaigns,kpis}.

import { Module } from '@nestjs/common';

import { ManagerCommHistoryQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-controllers/manager-communications-history-query.controller';
import { ManagerCommHistoryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-repositories/manager-communications-history-read.repository';
import { ManagerCommHistoryQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-services/manager-communications-history-query.service';

/** Autonomous read-only sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [ManagerCommHistoryQueryController],
  providers: [ManagerCommHistoryReadRepository, ManagerCommHistoryQueryService],
})
export class CommunicationsHistoryModule {}
