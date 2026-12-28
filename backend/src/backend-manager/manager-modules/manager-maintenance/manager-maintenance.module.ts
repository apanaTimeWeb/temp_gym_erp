// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-maintenance (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerMaintenanceModule -> mounts MaintenanceRequestsModule.

import { Module } from '@nestjs/common';

import { MaintenanceRequestsModule } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [MaintenanceRequestsModule],
})
export class ManagerMaintenanceModule {}
