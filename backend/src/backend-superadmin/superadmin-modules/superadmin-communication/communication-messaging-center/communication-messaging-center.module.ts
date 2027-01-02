// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-communication/communication-messaging-center (Rule 0A.2).
// FLOW: SuperadminCommunicationModule imports CommunicationMessagingCenterModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminMessagingCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-controllers/superadmin-messaging-center-command.controller';
import { SuperadminMessagingQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-controllers/superadmin-messaging-center-query.controller';
import { SuperadminMessagingReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/superadmin-messaging-center-read.repository';
import { SuperadminMessagingWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/superadmin-messaging-center-write.repository';
import { SuperadminMessagingCenterLeadsService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-leads.service';
import { SuperadminMessagingOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-orchestrator.service';
import { SuperadminMessagingQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-query.service';

/** Autonomous sub-module owning /superadmin/messaging direct tenant message queueing and history. */
@Module({
  controllers: [SuperadminMessagingQueryController, SuperadminMessagingCommandController],
  providers: [
    SuperadminMessagingReadRepository,
    SuperadminMessagingWriteRepository,
    SuperadminMessagingQueryService,
    SuperadminMessagingOrchestratorService,
    SuperadminMessagingCenterLeadsService,
  ],
})
export class CommunicationMessagingCenterModule {}
