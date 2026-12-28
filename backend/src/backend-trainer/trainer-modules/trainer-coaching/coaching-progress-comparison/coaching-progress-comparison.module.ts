// RESPONSIBILITY: Autonomous read-only NestJS feature module for trainer progress comparison (Rules 0A.2, 0E, 0I).
// FLOW: TrainerCoachingModule -> CoachingProgressComparisonModule -> QueryController -> QueryService -> ReadRepository.

import { Module } from '@nestjs/common';

import { TrainerComparisonQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-controllers/trainer-coaching-progress-comparison-query.controller';
import { TrainerComparisonReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-repositories/trainer-coaching-progress-comparison-read.repository';
import { TrainerComparisonQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-services/trainer-coaching-progress-comparison-query.service';

/** Autonomous read-only feature module consuming only 2/7 host @Global() core slots. */
@Module({
  controllers: [TrainerComparisonQueryController],
  providers: [TrainerComparisonReadRepository, TrainerComparisonQueryService],
})
export class CoachingProgressComparisonModule {}
