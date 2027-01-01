// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-dashboard (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminDashboardModule -> mounts DashboardOverviewModule (1/1 complete).

import { Module } from '@nestjs/common';

import { DashboardOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/dashboard-overview.module';

/** Pure aggregator module for superadmin-dashboard (zero unnecessary exports). */
@Module({
  imports: [DashboardOverviewModule],
})
export class SuperadminDashboardModule {}
