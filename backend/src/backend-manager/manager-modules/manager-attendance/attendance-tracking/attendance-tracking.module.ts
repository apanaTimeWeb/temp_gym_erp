// RESPONSIBILITY: Autonomous Tier 4 feature module wiring attendance-tracking controllers, services & concern-split repos (Rules 0E, 0H, 0I).
import { Module } from '@nestjs/common';

import { ManagerAttendanceTrackingCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-controllers/manager-attendance-tracking-command.controller';
import { ManagerAttendanceTrackingQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-controllers/manager-attendance-tracking-query.controller';
import { ManagerAttendanceTrackingLookupRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-lookup.repository';
import { ManagerAttendanceTrackingReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-read.repository';
import { ManagerAttendanceTrackingWriteRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-write.repository';
import { ManagerAttendanceTrackingOrchestratorService } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-services/manager-attendance-tracking-orchestrator.service';
import { ManagerAttendanceTrackingQueryService } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-services/manager-attendance-tracking-query.service';

@Module({
  controllers: [ManagerAttendanceTrackingQueryController, ManagerAttendanceTrackingCommandController],
  providers: [
    ManagerAttendanceTrackingReadRepository,
    ManagerAttendanceTrackingLookupRepository,
    ManagerAttendanceTrackingWriteRepository,
    ManagerAttendanceTrackingQueryService,
    ManagerAttendanceTrackingOrchestratorService,
  ],
})
export class AttendanceTrackingModule {}
