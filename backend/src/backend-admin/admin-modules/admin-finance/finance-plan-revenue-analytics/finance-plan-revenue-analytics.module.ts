// RESPONSIBILITY: Feature NestJS module for admin-finance/finance-plan-revenue-analytics (strict read-only; zero exports).
// FLOW: AdminFinanceModule imports FinancePlanRevenueAnalyticsModule.

import { Module } from '@nestjs/common';

import { AdminFinancePlanRevenueAnalyticsQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-controllers/admin-finance-plan-revenue-analytics-query.controller';
import { AdminFinancePlanRevenueAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-repositories/admin-finance-plan-revenue-analytics-read.repository';
import { AdminFinancePlanRevenueAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-services/admin-finance-plan-revenue-analytics-query.service';

/** Autonomous read-only plan revenue analytics module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminFinancePlanRevenueAnalyticsQueryController],
  providers: [
    AdminFinancePlanRevenueAnalyticsReadRepository,
    AdminFinancePlanRevenueAnalyticsQueryService,
  ],
})
export class FinancePlanRevenueAnalyticsModule {}
