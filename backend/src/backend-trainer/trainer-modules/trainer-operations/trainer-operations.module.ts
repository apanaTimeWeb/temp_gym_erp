// RESPONSIBILITY: Pure Tier-3 aggregator module for trainer-operations domain (Rule 0A.2 Domain Quarantine).
// FLOW: BackendTrainerModule imports TrainerOperationsModule -> mounts autonomous trainer-operations sub-modules.

import { Module } from '@nestjs/common';

import { OperationsLeaveRequestsModule } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/operations-leave-requests.module';
import { OperationsMemberAttendanceModule } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/operations-member-attendance.module';
import { OperationsTrainerAttendanceModule } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/operations-trainer-attendance.module';
import { OperationsWeeklyAvailabilityModule } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/operations-weekly-availability.module';

/** Pure domain aggregator for trainer-operations (zero controllers/services/repositories in root). */
@Module({
  imports: [
    OperationsWeeklyAvailabilityModule,
    OperationsTrainerAttendanceModule,
    OperationsMemberAttendanceModule,
    OperationsLeaveRequestsModule,
  ],
  exports: [
    OperationsWeeklyAvailabilityModule,
    OperationsTrainerAttendanceModule,
    OperationsMemberAttendanceModule,
    OperationsLeaveRequestsModule,
  ],
})
export class TrainerOperationsModule {}
