// RESPONSIBILITY: Autonomous NestJS feature module for trainer attendance (Rules 0A.2, 0E, 0I).
// FLOW: TrainerOperationsModule -> OperationsTrainerAttendanceModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { TrainerAttendanceCommandController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-controllers/trainer-operations-trainer-attendance-command.controller';
import { TrainerAttendanceQueryController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-controllers/trainer-operations-trainer-attendance-query.controller';
import { TrainerAttendanceReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-repositories/trainer-operations-trainer-attendance-read.repository';
import { TrainerAttendanceWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-repositories/trainer-operations-trainer-attendance-write.repository';
import { TrainerAttendanceOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-services/trainer-operations-trainer-attendance-orchestrator.service';
import { TrainerAttendanceQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-services/trainer-operations-trainer-attendance-query.service';

/** Autonomous feature module referencing admin-owned TENANT_DB.attendance_records (zero duplicate DDL, 4/7 core slots). */
@Module({
  controllers: [TrainerAttendanceQueryController, TrainerAttendanceCommandController],
  providers: [
    TrainerAttendanceReadRepository,
    TrainerAttendanceWriteRepository,
    TrainerAttendanceQueryService,
    TrainerAttendanceOrchestratorService,
  ],
})
export class OperationsTrainerAttendanceModule {}
