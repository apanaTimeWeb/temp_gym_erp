// RESPONSIBILITY: Domain aggregator module for admin-dashboard (1/1 submodule: dashboard-overview).
// FLOW: BackendAdminModule -> AdminDashboardModule -> DashboardOverviewModule.

import { Module } from '@nestjs/common';

import { DashboardOverviewModule } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/dashboard-overview.module';

/** Aggregator module for admin-dashboard domain (zero exports). */
@Module({
  imports: [DashboardOverviewModule],
})
export class AdminDashboardModule {}
