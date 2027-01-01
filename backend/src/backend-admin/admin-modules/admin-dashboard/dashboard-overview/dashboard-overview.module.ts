// RESPONSIBILITY: Feature NestJS module for admin-dashboard/dashboard-overview (strict read-only; zero exports).
// FLOW: AdminDashboardModule imports DashboardOverviewModule.

import { Module } from '@nestjs/common';

import { AdminDashboardOverviewQueryController } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-controllers/admin-dashboard-overview-query.controller';
import { AdminDashboardOverviewActivityRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-activity.repository';
import { AdminDashboardOverviewCountsRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-counts.repository';
import { AdminDashboardOverviewFinanceRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-finance.repository';
import { AdminDashboardOverviewQueryService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview-query.service';

/** Autonomous read-only dashboard overview module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminDashboardOverviewQueryController],
  providers: [
    AdminDashboardOverviewCountsRepository,
    AdminDashboardOverviewFinanceRepository,
    AdminDashboardOverviewActivityRepository,
    AdminDashboardOverviewQueryService,
  ],
})
export class DashboardOverviewModule {}
