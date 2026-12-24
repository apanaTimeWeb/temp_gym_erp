// RESPONSIBILITY: Feature NestJS module for admin-hr/hr-performance-analytics (strict read-only; zero exports).
// FLOW: AdminHrModule imports HrPerformanceAnalyticsModule.

import { Module } from '@nestjs/common';

import { AdminHrPerformanceAnalyticsQueryController } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-controllers/admin-hr-performance-analytics-query.controller';
import { AdminHrPerformanceAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-repositories/admin-hr-performance-analytics-read.repository';
import { AdminHrPerformanceAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-services/admin-hr-performance-analytics-query.service';

/** Autonomous read-only HR performance analytics module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminHrPerformanceAnalyticsQueryController],
  providers: [
    AdminHrPerformanceAnalyticsReadRepository,
    AdminHrPerformanceAnalyticsQueryService,
  ],
})
export class HrPerformanceAnalyticsModule {}
