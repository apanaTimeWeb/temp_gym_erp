// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-communications (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerCommunicationsModule -> mounts completed manager-communications sub-modules incrementally.

import { Module } from '@nestjs/common';

import { CommunicationsAutomationsModule } from '@/backend-manager/manager-modules/manager-communications/communications-automations/communications-automations.module';
import { CommunicationsChurnRecoveryModule } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/communications-churn-recovery.module';
import { CommunicationsComposeModule } from '@/backend-manager/manager-modules/manager-communications/communications-compose/communications-compose.module';
import { CommunicationsHistoryModule } from '@/backend-manager/manager-modules/manager-communications/communications-history/communications-history.module';
import { NotificationsInboxModule } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [
    CommunicationsAutomationsModule,
    CommunicationsChurnRecoveryModule,
    CommunicationsComposeModule,
    CommunicationsHistoryModule,
    NotificationsInboxModule,
  ],
})
export class ManagerCommunicationsModule {}
