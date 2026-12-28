// RESPONSIBILITY: Autonomous NestJS feature module for trainer individual progress tracking (Rules 0A.2, 0E, 0I).
// FLOW: TrainerCoachingModule -> CoachingIndividualProgressModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { TrainerProgressCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-controllers/trainer-coaching-individual-progress-command.controller';
import { TrainerProgressQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-controllers/trainer-coaching-individual-progress-query.controller';
import { TrainerProgressReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-repositories/trainer-coaching-individual-progress-read.repository';
import { TrainerProgressWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-repositories/trainer-coaching-individual-progress-write.repository';
import { TrainerProgressOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-services/trainer-coaching-individual-progress-orchestrator.service';
import { TrainerProgressQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-services/trainer-coaching-individual-progress-query.service';

/** Autonomous feature module owning TENANT_DB.member_progress_logs (5/7 core slots). */
@Module({
  controllers: [TrainerProgressQueryController, TrainerProgressCommandController],
  providers: [
    TrainerProgressReadRepository,
    TrainerProgressWriteRepository,
    TrainerProgressQueryService,
    TrainerProgressOrchestratorService,
  ],
})
export class CoachingIndividualProgressModule {}
