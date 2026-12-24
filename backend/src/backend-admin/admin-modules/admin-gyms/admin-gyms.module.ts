// RESPONSIBILITY: Pure aggregator module composing autonomous admin-gyms child sub-modules (Rule 0A.2 Domain Quarantine).
// FLOW: BackendAdminModule -> AdminGymsModule -> 3 autonomous admin-gyms sub-modules.

import { Module } from '@nestjs/common';

import { GymsBranchesDirectoryModule } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/gyms-branches-directory.module';
import { GymsComparisonModule } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/gyms-comparison.module';
import { GymsHealthAlertsMonitoringModule } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/gyms-health-alerts-monitoring.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [GymsBranchesDirectoryModule, GymsComparisonModule, GymsHealthAlertsMonitoringModule],
  exports: [GymsBranchesDirectoryModule, GymsComparisonModule, GymsHealthAlertsMonitoringModule],
})
export class AdminGymsModule {}
