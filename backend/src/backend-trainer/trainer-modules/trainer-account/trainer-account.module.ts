// RESPONSIBILITY: Pure Tier-3 aggregator module for trainer-account domain (Rule 0A.2 Domain Quarantine).
// FLOW: BackendTrainerModule imports TrainerAccountModule -> imports autonomous trainer-account sub-modules.

import { Module } from '@nestjs/common';

import { AccountNotificationsModule } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/account-notifications.module';
import { AccountPersonalProfileModule } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/account-personal-profile.module';
import { AccountSecurityModule } from '@/backend-trainer/trainer-modules/trainer-account/account-security/account-security.module';

/** Pure domain aggregator for trainer-account (zero controllers/services/repositories in root). */
@Module({
  imports: [AccountPersonalProfileModule, AccountSecurityModule, AccountNotificationsModule],
  exports: [AccountPersonalProfileModule, AccountSecurityModule, AccountNotificationsModule],
})
export class TrainerAccountModule {}
