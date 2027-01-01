// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-communication/communication-notifications (Rule 0A.2).
// FLOW: SuperadminCommunicationModule imports CommunicationNotificationsModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminNotificationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-controllers/superadmin-notifications-command.controller';
import { SuperadminNotificationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-controllers/superadmin-notifications-query.controller';
import { SuperadminNotificationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-read.repository';
import { SuperadminNotificationsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-write.repository';
import { SuperadminNotificationsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-services/superadmin-notifications-orchestrator.service';
import { SuperadminNotificationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-services/superadmin-notifications-query.service';

/** Autonomous sub-module owning /superadmin/messaging/notifications per-user inbox and read actions. */
@Module({
  controllers: [SuperadminNotificationsQueryController, SuperadminNotificationsCommandController],
  providers: [
    SuperadminNotificationsReadRepository,
    SuperadminNotificationsWriteRepository,
    SuperadminNotificationsQueryService,
    SuperadminNotificationsOrchestratorService,
  ],
})
export class CommunicationNotificationsModule {}
