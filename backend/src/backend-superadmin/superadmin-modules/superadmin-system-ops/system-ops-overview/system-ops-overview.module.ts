// RESPONSIBILITY: Autonomous NestJS module for system-ops-overview (Rules 0A.1, 0I, 75).
// FLOW: SuperadminSystemOpsModule -> imports leaf module (zero exports, zero DDL, read-only).

import { Module } from '@nestjs/common';

import { SuperadminOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-controllers/superadmin-overview-query.controller';
import { SuperadminOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-repositories/superadmin-overview-read.repository';
import { SuperadminOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-services/superadmin-overview-query.service';

/** Autonomous read-only System Ops summary submodule (strictly zero exports). */
@Module({
  controllers: [SuperadminOverviewQueryController],
  providers: [SuperadminOverviewReadRepository, SuperadminOverviewQueryService],
})
export class SystemOpsOverviewModule {}
