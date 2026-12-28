// RESPONSIBILITY: Autonomous Tier 4 read-only feature module wiring assigned-workout-plans (Rules 0E, 0H, 0I).
import { Module } from '@nestjs/common';

import { ManagerAssignedWorkoutPlansQueryController } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-controllers/manager-assigned-workout-plans-query.controller';
import { ManagerAssignedWorkoutPlansReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-repositories/manager-assigned-workout-plans-read.repository';
import { ManagerAssignedWorkoutPlansQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-services/manager-assigned-workout-plans-query.service';

@Module({
  controllers: [ManagerAssignedWorkoutPlansQueryController],
  providers: [
    ManagerAssignedWorkoutPlansReadRepository,
    ManagerAssignedWorkoutPlansQueryService,
  ],
})
export class AssignedWorkoutPlansModule {}
