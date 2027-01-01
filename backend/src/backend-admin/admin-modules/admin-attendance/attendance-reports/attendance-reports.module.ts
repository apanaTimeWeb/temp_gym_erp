// RESPONSIBILITY: Registers query controller, service, and read repository for attendance-reports (Rules 0A.2, 0E).
// FLOW: AdminAttendanceModule imports AttendanceReportsModule -> mounts GET /api/v1/admin/reports/attendance{,/branch-references}.

import { Module } from '@nestjs/common';

import { AdminAttendanceReportsQueryController } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-controllers/admin-attendance-reports-query.controller';
import { AdminAttendanceReportsReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-repositories/admin-attendance-reports-read.repository';
import { AdminAttendanceReportsQueryService } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-services/admin-attendance-reports-query.service';

/** Autonomous read-only sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminAttendanceReportsQueryController],
  providers: [AdminAttendanceReportsReadRepository, AdminAttendanceReportsQueryService],
})
export class AttendanceReportsModule {}
