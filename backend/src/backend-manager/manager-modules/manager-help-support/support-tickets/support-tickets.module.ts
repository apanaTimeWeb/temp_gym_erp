// RESPONSIBILITY: Registers controllers, services, and repositories for support-tickets (Rules 0A.2, 0E).
// FLOW: ManagerHelpSupportModule imports SupportTicketsModule -> mounts /api/v1/manager/support-tickets*.

import { Module } from '@nestjs/common';

import { ManagerSupportTicketsCommandController } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-controllers/manager-support-tickets-command.controller';
import { ManagerSupportTicketsQueryController } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-controllers/manager-support-tickets-query.controller';
import { ManagerSupportTicketsReadRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-read.repository';
import { ManagerSupportTicketsWriteRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-write.repository';
import { ManagerSupportTicketsBridgeService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-bridge.service';
import { ManagerSupportTicketsOrchestratorService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-orchestrator.service';
import { ManagerSupportTicketsQueryService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerSupportTicketsQueryController,
    ManagerSupportTicketsCommandController,
  ],
  providers: [
    ManagerSupportTicketsReadRepository,
    ManagerSupportTicketsWriteRepository,
    ManagerSupportTicketsQueryService,
    ManagerSupportTicketsOrchestratorService,
    ManagerSupportTicketsBridgeService,
  ],
})
export class SupportTicketsModule {}
