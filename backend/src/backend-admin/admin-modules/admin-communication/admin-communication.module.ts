// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-communication sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminCommunicationModule -> active autonomous admin-communication sub-modules.

import { Module } from '@nestjs/common';

import { CommunicationNoticesAndAnnouncementsModule } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/communication-notices-and-announcements.module';
import { CommunicationNotificationsCenterModule } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/communication-notifications-center.module';
import { CommunicationWhatsappCampaignsModule } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/communication-whatsapp-campaigns.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [
    CommunicationNoticesAndAnnouncementsModule,
    CommunicationNotificationsCenterModule,
    CommunicationWhatsappCampaignsModule,
  ],
  exports: [
    CommunicationNoticesAndAnnouncementsModule,
    CommunicationNotificationsCenterModule,
    CommunicationWhatsappCampaignsModule,
  ],
})
export class AdminCommunicationModule {}
