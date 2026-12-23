// RESPONSIBILITY: Autonomous NestJS module for support-tickets-management (Rules 0A.1, 0I, 75).
// FLOW: SuperadminSupportModule -> imports leaf module (zero exports, forFeature only).

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SuperadminSupportTicketsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-controllers/superadmin-support-tickets-command.controller';
import { SuperadminSupportTicketsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-controllers/superadmin-support-tickets-query.controller';
import { PlatformSupportTicketMessageEntity } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/platform-support-ticket-message.entity';
import { PlatformSupportTicketEntity } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/platform-support-ticket.entity';
import { SuperadminSupportTicketsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-read.repository';
import { SuperadminSupportTicketsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-write.repository';
import { SuperadminSupportTicketsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-orchestrator.service';
import { SuperadminSupportTicketsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-query.service';

/** Autonomous platform support-tickets submodule (strictly zero exports). */
@Module({
  imports: [
    TypeOrmModule.forFeature([PlatformSupportTicketEntity, PlatformSupportTicketMessageEntity]),
  ],
  controllers: [SuperadminSupportTicketsQueryController, SuperadminSupportTicketsCommandController],
  providers: [
    SuperadminSupportTicketsReadRepository,
    SuperadminSupportTicketsWriteRepository,
    SuperadminSupportTicketsQueryService,
    SuperadminSupportTicketsOrchestratorService,
  ],
})
export class SupportTicketsManagementModule {}
