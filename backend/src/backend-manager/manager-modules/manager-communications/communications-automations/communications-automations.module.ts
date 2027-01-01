// RESPONSIBILITY: Registers controllers, services, and repositories for communications-automations (Rules 0A.2, 0E).
// FLOW: ManagerCommunicationsModule imports CommunicationsAutomationsModule -> mounts /api/v1/manager/communications/automations*.

import { Module } from '@nestjs/common';

import { ManagerCommAutomationsCommandController } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-controllers/manager-communications-automations-command.controller';
import { ManagerCommAutomationsQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-controllers/manager-communications-automations-query.controller';
import { ManagerCommAutomationsReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/manager-communications-automations-read.repository';
import { ManagerCommAutomationsWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/manager-communications-automations-write.repository';
import { ManagerCommAutomationsOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-services/manager-communications-automations-orchestrator.service';
import { ManagerCommAutomationsQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-services/manager-communications-automations-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerCommAutomationsQueryController,
    ManagerCommAutomationsCommandController,
  ],
  providers: [
    ManagerCommAutomationsReadRepository,
    ManagerCommAutomationsWriteRepository,
    ManagerCommAutomationsQueryService,
    ManagerCommAutomationsOrchestratorService,
  ],
})
export class CommunicationsAutomationsModule {}
