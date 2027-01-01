// RESPONSIBILITY: Registers query controller, query service, and split read repositories for communication-whatsapp-campaigns (Rules 0A.2, 0E).
// FLOW: AdminCommunicationModule imports CommWhatsappCampaignsModule -> mounts /api/v1/admin/campaigns/*.

import { Module } from '@nestjs/common';

import { AdminCommCampaignsQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-controllers/admin-communication-whatsapp-campaigns-query.controller';
import { AdminCommCampaignsReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/admin-communication-whatsapp-campaigns-read.repository';
import { AdminCommCampaignsRecipientRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-repositories/admin-communication-whatsapp-campaigns-recipient.repository';
import { AdminCommCampaignsQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-services/admin-communication-whatsapp-campaigns-query.service';

/** Autonomous read-only sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminCommCampaignsQueryController],
  providers: [
    AdminCommCampaignsReadRepository,
    AdminCommCampaignsRecipientRepository,
    AdminCommCampaignsQueryService,
  ],
})
export class CommunicationWhatsappCampaignsModule {}
