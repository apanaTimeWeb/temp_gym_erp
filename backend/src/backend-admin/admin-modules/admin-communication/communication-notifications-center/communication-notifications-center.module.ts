// RESPONSIBILITY: Registers controllers, services, and split repositories for communication-notifications-center (Rules 0A.2, 0E).
// FLOW: AdminCommunicationModule imports CommNotifsModule -> mounts /api/v1/admin/notifications*.

import { Module } from '@nestjs/common';

import { AdminCommNotifsCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-controllers/admin-communication-notifications-center-command.controller';
import { AdminCommNotifsQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-controllers/admin-communication-notifications-center-query.controller';
import { AdminCommNotifsReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/admin-communication-notifications-center-read.repository';
import { AdminCommNotifsWriteRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/admin-communication-notifications-center-write.repository';
import { AdminCommNotifsOrchestratorService } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-services/admin-communication-notifications-center-orchestrator.service';
import { AdminCommNotifsQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-services/admin-communication-notifications-center-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminCommNotifsQueryController, AdminCommNotifsCommandController],
  providers: [
    AdminCommNotifsReadRepository,
    AdminCommNotifsWriteRepository,
    AdminCommNotifsQueryService,
    AdminCommNotifsOrchestratorService,
  ],
})
export class CommunicationNotificationsCenterModule {}
