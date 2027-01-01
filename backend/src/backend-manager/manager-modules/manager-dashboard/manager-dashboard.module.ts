// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-dashboard (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerDashboardModule -> mounts completed manager-dashboard sub-modules incrementally.

import { Module } from '@nestjs/common';

import { BusinessSettingsModule } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings.module';
import { DashboardOverviewModule } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/dashboard-overview.module';
import { ProfileAndSecurityModule } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [BusinessSettingsModule, DashboardOverviewModule, ProfileAndSecurityModule],
})
export class ManagerDashboardModule {}
