// RESPONSIBILITY: Autonomous NestJS module for system-ops-infrastructure (Rules 0A.1, 0I, 75).
// FLOW: SuperadminSystemOpsModule -> imports leaf module (zero exports, zero DDL).

import { Module } from '@nestjs/common';

import { SuperadminInfrastructureQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-controllers/superadmin-infrastructure-query.controller';
import { SuperadminInfrastructureReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-repositories/superadmin-infrastructure-read.repository';
import { SuperadminInfrastructureQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-services/superadmin-infrastructure-query.service';

/** Autonomous read-only infrastructure monitoring submodule (strictly zero exports). */
@Module({
  controllers: [SuperadminInfrastructureQueryController],
  providers: [SuperadminInfrastructureReadRepository, SuperadminInfrastructureQueryService],
})
export class SystemOpsInfrastructureModule {}
