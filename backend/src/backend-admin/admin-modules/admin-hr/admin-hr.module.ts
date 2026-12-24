// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-hr sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminHrModule -> 2 autonomous admin-hr sub-modules.

import { Module } from '@nestjs/common';

import { HrPerformanceAnalyticsModule } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/hr-performance-analytics.module';
import { HrStaffManagementModule } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/hr-staff-management.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [HrStaffManagementModule, HrPerformanceAnalyticsModule],
  exports: [HrStaffManagementModule, HrPerformanceAnalyticsModule],
})
export class AdminHrModule {}
