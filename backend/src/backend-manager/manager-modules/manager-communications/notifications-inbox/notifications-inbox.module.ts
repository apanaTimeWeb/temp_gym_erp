// RESPONSIBILITY: Registers controllers, services, and repositories for notifications-inbox (Rules 0A.2, 0E).
// FLOW: ManagerCommunicationsModule imports NotificationsInboxModule -> mounts /api/v1/manager/notifications*.

import { Module } from '@nestjs/common';

import { ManagerNotifsInboxCommandController } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-controllers/manager-notifications-inbox-command.controller';
import { ManagerNotifsInboxQueryController } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-controllers/manager-notifications-inbox-query.controller';
import { ManagerNotifsInboxReadRepository } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-repositories/manager-notifications-inbox-read.repository';
import { ManagerNotifsInboxWriteRepository } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-repositories/manager-notifications-inbox-write.repository';
import { ManagerNotifsInboxOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-services/manager-notifications-inbox-orchestrator.service';
import { ManagerNotifsInboxQueryService } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-services/manager-notifications-inbox-query.service';

/** Autonomous notifications-inbox sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerNotifsInboxQueryController,
    ManagerNotifsInboxCommandController,
  ],
  providers: [
    ManagerNotifsInboxReadRepository,
    ManagerNotifsInboxWriteRepository,
    ManagerNotifsInboxQueryService,
    ManagerNotifsInboxOrchestratorService,
  ],
})
export class NotificationsInboxModule {}
