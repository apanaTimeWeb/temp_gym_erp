// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-communication (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminCommunicationModule -> mounts all 3 autonomous submodules (3/3 complete).

import { Module } from '@nestjs/common';

import { CommunicationBroadcastsCampaignsModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/communication-broadcasts-campaigns.module';
import { CommunicationMessagingCenterModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/communication-messaging-center.module';
import { CommunicationNotificationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/communication-notifications.module';

/** Pure aggregator module for superadmin-communication (zero unnecessary exports). */
@Module({
  imports: [
    CommunicationBroadcastsCampaignsModule,
    CommunicationMessagingCenterModule,
    CommunicationNotificationsModule,
  ],
})
export class SuperadminCommunicationModule {}
