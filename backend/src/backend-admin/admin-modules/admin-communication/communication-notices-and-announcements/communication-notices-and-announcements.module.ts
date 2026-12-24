// RESPONSIBILITY: Registers controllers, services, and split repositories for communication-notices-and-announcements (Rules 0A.2, 0E).
// FLOW: AdminCommunicationModule imports CommNoticesModule -> mounts /api/v1/admin/announcements*.

import { Module } from '@nestjs/common';

import { AdminCommNoticesCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-controllers/admin-communication-notices-and-announcements-command.controller';
import { AdminCommNoticesQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-controllers/admin-communication-notices-and-announcements-query.controller';
import { AdminCommNoticesReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/admin-communication-notices-and-announcements-read.repository';
import { AdminCommNoticesWriteRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/admin-communication-notices-and-announcements-write.repository';
import { AdminCommNoticesOrchestratorService } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-services/admin-communication-notices-and-announcements-orchestrator.service';
import { AdminCommNoticesQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-services/admin-communication-notices-and-announcements-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminCommNoticesQueryController, AdminCommNoticesCommandController],
  providers: [
    AdminCommNoticesReadRepository,
    AdminCommNoticesWriteRepository,
    AdminCommNoticesQueryService,
    AdminCommNoticesOrchestratorService,
  ],
})
export class CommunicationNoticesAndAnnouncementsModule {}
