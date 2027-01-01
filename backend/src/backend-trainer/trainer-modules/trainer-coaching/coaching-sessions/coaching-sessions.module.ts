// RESPONSIBILITY: Autonomous NestJS feature module for trainer coaching sessions (Rules 0A.2, 0E, 0I).
// FLOW: TrainerCoachingModule -> CoachingSessionsModule -> Controllers -> Services -> Repositories.

import { Module } from '@nestjs/common';

import { TrainerSessionCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-controllers/trainer-coaching-sessions-command.controller';
import { TrainerSessionQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-controllers/trainer-coaching-sessions-query.controller';
import { TrainerSessionReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/trainer-coaching-sessions-read.repository';
import { TrainerSessionWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-repositories/trainer-coaching-sessions-write.repository';
import { TrainerSessionOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-orchestrator.service';
import { TrainerSessionQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-query.service';

/** Autonomous feature module owning TENANT_DB.coaching_sessions (4/7 core slots). */
@Module({
  controllers: [TrainerSessionQueryController, TrainerSessionCommandController],
  providers: [
    TrainerSessionReadRepository,
    TrainerSessionWriteRepository,
    TrainerSessionQueryService,
    TrainerSessionOrchestratorService,
  ],
})
export class CoachingSessionsModule {}
