// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-attendance (Rules 0A, 0E).
import { Module } from '@nestjs/common';

import { AttendanceTrackingModule } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/attendance-tracking.module';

@Module({
  imports: [AttendanceTrackingModule],
})
export class ManagerAttendanceModule {}
