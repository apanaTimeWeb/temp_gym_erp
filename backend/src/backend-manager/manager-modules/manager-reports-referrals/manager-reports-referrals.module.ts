// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-reports-referrals (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerReportsReferralsModule -> mounts completed sub-modules incrementally.

import { Module } from '@nestjs/common';

import { ReferralsRewardsModule } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards.module';
import { ReportsOverviewModule } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [ReferralsRewardsModule, ReportsOverviewModule],
})
export class ManagerReportsReferralsModule {}
