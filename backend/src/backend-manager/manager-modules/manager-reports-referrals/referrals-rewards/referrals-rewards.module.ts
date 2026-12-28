// RESPONSIBILITY: Autonomous Tier 4 feature module wiring referrals-rewards controllers, services, and repositories (Rules 0E, 0H, 0I).
// FLOW: ManagerReportsReferralsModule imports ReferralsRewardsModule (zero exports, zero .forRoot(), zero sibling imports).

import { Module } from '@nestjs/common';

import { ManagerReferralsRewardsCommandController } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-controllers/manager-referrals-rewards-command.controller';
import { ManagerReferralsRewardsQueryController } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-controllers/manager-referrals-rewards-query.controller';
import { ManagerReferralsRewardsReadRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/manager-referrals-rewards-read.repository';
import { ManagerReferralsRewardsWriteRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/manager-referrals-rewards-write.repository';
import { ManagerReferralsRewardsOrchestratorService } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-services/manager-referrals-rewards-orchestrator.service';
import { ManagerReferralsRewardsQueryService } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-services/manager-referrals-rewards-query.service';

/** Standalone feature module for manager referral tracking and reward claims. */
@Module({
  controllers: [ManagerReferralsRewardsQueryController, ManagerReferralsRewardsCommandController],
  providers: [
    ManagerReferralsRewardsReadRepository,
    ManagerReferralsRewardsWriteRepository,
    ManagerReferralsRewardsQueryService,
    ManagerReferralsRewardsOrchestratorService,
  ],
})
export class ReferralsRewardsModule {}
