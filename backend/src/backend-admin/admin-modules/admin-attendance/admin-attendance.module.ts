// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-attendance sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminAttendanceModule -> AttendanceDashboardModule + AttendanceReportsModule.

import { Module } from '@nestjs/common';

import { AttendanceDashboardModule } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/attendance-dashboard.module';
import { AttendanceReportsModule } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/attendance-reports.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [AttendanceDashboardModule, AttendanceReportsModule],
  exports: [AttendanceDashboardModule, AttendanceReportsModule],
})
export class AdminAttendanceModule {}
