// RESPONSIBILITY: Registers controllers, services, and repositories for attendance-dashboard (Rules 0A.2, 0E).
// FLOW: AdminAttendanceModule imports AttendanceDashboardModule -> mounts 8 attendance dashboard endpoints.

import { Module } from '@nestjs/common';

import { AdminAttendanceDashboardCommandController } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-controllers/admin-attendance-dashboard-command.controller';
import { AdminAttendanceDashboardQueryController } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-controllers/admin-attendance-dashboard-query.controller';
import { AdminAttendanceDashboardMemberReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-member-read.repository';
import { AdminAttendanceDashboardStaffReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-staff-read.repository';
import { AdminAttendanceDashboardWriteRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-write.repository';
import { AdminAttendanceDashboardOrchestratorService } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-services/admin-attendance-dashboard-orchestrator.service';
import { AdminAttendanceDashboardQueryService } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-services/admin-attendance-dashboard-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    AdminAttendanceDashboardQueryController,
    AdminAttendanceDashboardCommandController,
  ],
  providers: [
    AdminAttendanceDashboardMemberReadRepository,
    AdminAttendanceDashboardStaffReadRepository,
    AdminAttendanceDashboardWriteRepository,
    AdminAttendanceDashboardQueryService,
    AdminAttendanceDashboardOrchestratorService,
  ],
})
export class AttendanceDashboardModule {}
