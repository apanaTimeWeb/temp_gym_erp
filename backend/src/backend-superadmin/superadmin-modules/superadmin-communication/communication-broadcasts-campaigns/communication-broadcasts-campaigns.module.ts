// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-communication/communication-broadcasts-campaigns (Rule 0A.2).
// FLOW: SuperadminCommunicationModule imports CommunicationBroadcastsCampaignsModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminBroadcastsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-controllers/superadmin-broadcasts-command.controller';
import { SuperadminBroadcastsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-controllers/superadmin-broadcasts-query.controller';
import { SuperadminBroadcastsDeliveryRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-delivery.repository';
import { SuperadminBroadcastsLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-lifecycle.repository';
import { SuperadminBroadcastsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-read.repository';
import { SuperadminBroadcastsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-write.repository';
import { SuperadminBroadcastsBridgeService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-bridge.service';
import { SuperadminBroadcastsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-orchestrator.service';
import { SuperadminBroadcastsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-query.service';

/** Autonomous sub-module owning /superadmin/broadcasts campaigns and delivery queueing. */
@Module({
  controllers: [SuperadminBroadcastsQueryController, SuperadminBroadcastsCommandController],
  providers: [
    SuperadminBroadcastsReadRepository,
    SuperadminBroadcastsWriteRepository,
    SuperadminBroadcastsLifecycleRepository,
    SuperadminBroadcastsDeliveryRepository,
    SuperadminBroadcastsQueryService,
    SuperadminBroadcastsOrchestratorService,
    SuperadminBroadcastsBridgeService,
  ],
})
export class CommunicationBroadcastsCampaignsModule {}
