// RESPONSIBILITY: Root role container module composing TrainerCoreModule and active trainer-modules (Rule 2).
// FLOW: AppModule imports BackendTrainerModule -> mounts completed trainer domain modules incrementally.

import { Module } from '@nestjs/common';

import { TrainerCoreModule } from '@/backend-trainer/trainer-core/trainer-core.module';
import { TrainerAccountModule } from '@/backend-trainer/trainer-modules/trainer-account/trainer-account.module';
import { TrainerCoachingModule } from '@/backend-trainer/trainer-modules/trainer-coaching/trainer-coaching.module';
import { TrainerDashboardModule } from '@/backend-trainer/trainer-modules/trainer-dashboard/trainer-dashboard.module';
import { TrainerEarningsModule } from '@/backend-trainer/trainer-modules/trainer-earnings/trainer-earnings.module';
import { TrainerMembersModule } from '@/backend-trainer/trainer-modules/trainer-members/trainer-members.module';
import { TrainerOperationsModule } from '@/backend-trainer/trainer-modules/trainer-operations/trainer-operations.module';

/** Role module for backend-trainer (all 6 domains / 17 submodules mounted; zero exports). */
@Module({
  imports: [
    TrainerCoreModule,
    TrainerAccountModule,
    TrainerMembersModule,
    TrainerCoachingModule,
    TrainerOperationsModule,
    TrainerEarningsModule,
    TrainerDashboardModule,
  ],
})
export class BackendTrainerModule {}
