// RESPONSIBILITY: Registers controllers, services, and repositories for communications-churn-recovery (Rules 0A.2, 0E).
// FLOW: ManagerCommunicationsModule imports CommunicationsChurnRecoveryModule -> mounts /api/v1/manager/communications/{churned-members,churn-kpis,win-back}.

import { Module } from '@nestjs/common';

import { ManagerCommChurnRecoveryCommandController } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-controllers/manager-communications-churn-recovery-command.controller';
import { ManagerCommChurnRecoveryQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-controllers/manager-communications-churn-recovery-query.controller';
import { ManagerCommChurnRecoveryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/manager-communications-churn-recovery-read.repository';
import { ManagerCommChurnRecoveryWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/manager-communications-churn-recovery-write.repository';
import { ManagerCommChurnRecoveryOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-services/manager-communications-churn-recovery-orchestrator.service';
import { ManagerCommChurnRecoveryQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-services/manager-communications-churn-recovery-query.service';

/** Autonomous churn-recovery sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerCommChurnRecoveryQueryController,
    ManagerCommChurnRecoveryCommandController,
  ],
  providers: [
    ManagerCommChurnRecoveryReadRepository,
    ManagerCommChurnRecoveryWriteRepository,
    ManagerCommChurnRecoveryQueryService,
    ManagerCommChurnRecoveryOrchestratorService,
  ],
})
export class CommunicationsChurnRecoveryModule {}
