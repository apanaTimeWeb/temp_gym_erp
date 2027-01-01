// RESPONSIBILITY: Autonomous NestJS feature module for trainer leave requests (Rules 0A.2, 0E, 0I).
// FLOW: TrainerOperationsModule -> OperationsLeaveRequestsModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { TrainerLeaveCommandController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-controllers/trainer-operations-leave-requests-command.controller';
import { TrainerLeaveQueryController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-controllers/trainer-operations-leave-requests-query.controller';
import { TrainerLeaveReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-read.repository';
import { TrainerLeaveWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-write.repository';
import { TrainerLeaveOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-services/trainer-operations-leave-requests-orchestrator.service';
import { TrainerLeaveQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-services/trainer-operations-leave-requests-query.service';

/** Autonomous feature module owning TENANT_DB.trainer_leave_requests (4/7 core slots). */
@Module({
  controllers: [TrainerLeaveQueryController, TrainerLeaveCommandController],
  providers: [
    TrainerLeaveReadRepository,
    TrainerLeaveWriteRepository,
    TrainerLeaveQueryService,
    TrainerLeaveOrchestratorService,
  ],
})
export class OperationsLeaveRequestsModule {}
