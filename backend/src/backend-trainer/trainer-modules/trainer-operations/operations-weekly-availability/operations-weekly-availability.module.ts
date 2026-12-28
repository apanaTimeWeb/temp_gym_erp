// RESPONSIBILITY: Autonomous NestJS feature module for trainer weekly availability (Rules 0A.2, 0E, 0I).
// FLOW: TrainerOperationsModule -> OperationsWeeklyAvailabilityModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { TrainerAvailabilityCommandController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-controllers/trainer-operations-weekly-availability-command.controller';
import { TrainerAvailabilityQueryController } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-controllers/trainer-operations-weekly-availability-query.controller';
import { TrainerAvailabilityReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-repositories/trainer-operations-weekly-availability-read.repository';
import { TrainerAvailabilityWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-repositories/trainer-operations-weekly-availability-write.repository';
import { TrainerAvailabilityOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-services/trainer-operations-weekly-availability-orchestrator.service';
import { TrainerAvailabilityQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-services/trainer-operations-weekly-availability-query.service';

/** Autonomous feature module owning TENANT_DB.trainer_availability (4/7 core slots). */
@Module({
  controllers: [TrainerAvailabilityQueryController, TrainerAvailabilityCommandController],
  providers: [
    TrainerAvailabilityReadRepository,
    TrainerAvailabilityWriteRepository,
    TrainerAvailabilityQueryService,
    TrainerAvailabilityOrchestratorService,
  ],
})
export class OperationsWeeklyAvailabilityModule {}
