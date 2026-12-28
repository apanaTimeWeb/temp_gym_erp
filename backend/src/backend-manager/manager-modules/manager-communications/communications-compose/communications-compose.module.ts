// RESPONSIBILITY: Registers controllers, services, and repositories for communications-compose (Rules 0A.2, 0E).
// FLOW: ManagerCommunicationsModule imports CommunicationsComposeModule -> mounts /api/v1/manager/communications/{segments/:segment,campaigns}.

import { Module } from '@nestjs/common';

import { ManagerCommComposeCommandController } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-controllers/manager-communications-compose-command.controller';
import { ManagerCommComposeQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-controllers/manager-communications-compose-query.controller';
import { ManagerCommComposeReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-communications-compose-read.repository';
import { ManagerCommComposeWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-communications-compose-write.repository';
import { ManagerCommComposeOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-services/manager-communications-compose-orchestrator.service';
import { ManagerCommComposeQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-services/manager-communications-compose-query.service';

/** Autonomous campaign-compose sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerCommComposeQueryController,
    ManagerCommComposeCommandController,
  ],
  providers: [
    ManagerCommComposeReadRepository,
    ManagerCommComposeWriteRepository,
    ManagerCommComposeQueryService,
    ManagerCommComposeOrchestratorService,
  ],
})
export class CommunicationsComposeModule {}
