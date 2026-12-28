// RESPONSIBILITY: Autonomous NestJS feature module for read-only trainer dashboard overview (Rules 0A.2, 0E, 0I).
// FLOW: TrainerDashboardModule -> DashboardOverviewModule -> QueryController -> QueryService -> ReadRepository.

import { Module } from '@nestjs/common';

import { TrainerDashboardQueryController } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-controllers/trainer-dashboard-overview-query.controller';
import { TrainerDashboardReadRepository } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-repositories/trainer-dashboard-overview-read.repository';
import { TrainerDashboardQueryService } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-services/trainer-dashboard-overview-query.service';

/** Autonomous read-only dashboard module (zero owned tables, zero emitted events, 2/7 core slots). */
@Module({
  controllers: [TrainerDashboardQueryController],
  providers: [TrainerDashboardReadRepository, TrainerDashboardQueryService],
})
export class DashboardOverviewModule {}
