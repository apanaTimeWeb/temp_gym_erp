// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-grievances (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerGrievancesModule -> mounts GrievanceResolutionModule.

import { Module } from '@nestjs/common';

import { GrievanceResolutionModule } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [GrievanceResolutionModule],
})
export class ManagerGrievancesModule {}
