// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-gyms/gyms-detail (Rule 0A.2).
// FLOW: SuperadminGymsModule imports GymsDetailModule.

import { Module } from '@nestjs/common';

import { SuperadminGymsDetailQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-controllers/superadmin-gyms-detail-query.controller';
import { SuperadminGymsDetailReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-repositories/superadmin-gyms-detail-read.repository';
import { SuperadminGymsDetailOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-services/superadmin-gyms-detail-orchestrator.service';

/** Autonomous sub-module owning GET /api/v1/superadmin/gym-detail/business-overview. */
@Module({
  controllers: [SuperadminGymsDetailQueryController],
  providers: [SuperadminGymsDetailReadRepository, SuperadminGymsDetailOrchestratorService],
  exports: [SuperadminGymsDetailOrchestratorService],
})
export class GymsDetailModule {}
