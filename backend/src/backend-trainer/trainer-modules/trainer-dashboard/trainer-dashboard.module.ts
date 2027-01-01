// RESPONSIBILITY: Pure Tier-3 aggregator module for trainer-dashboard domain (Rule 0A.2 Domain Quarantine).
// FLOW: BackendTrainerModule imports TrainerDashboardModule -> mounts DashboardOverviewModule.

import { Module } from '@nestjs/common';

import { DashboardOverviewModule } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/dashboard-overview.module';

/** Pure domain aggregator for trainer-dashboard (zero business logic in root). */
@Module({
  imports: [DashboardOverviewModule],
  exports: [DashboardOverviewModule],
})
export class TrainerDashboardModule {}
