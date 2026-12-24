// RESPONSIBILITY: Registers query/command controllers, services, and split repositories for gyms-health-alerts-monitoring (Rules 0A.2, 0E).
// FLOW: AdminGymsModule imports GymsHealthAlertsMonitoringModule -> mounts /api/v1/admin/gym-health-alerts{,/summary,/:id/dismiss}.

import { Module } from '@nestjs/common';

import { AdminGymsHealthAlertsMonitoringCommandController } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-controllers/admin-gyms-health-alerts-monitoring-command.controller';
import { AdminGymsHealthAlertsMonitoringQueryController } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-controllers/admin-gyms-health-alerts-monitoring-query.controller';
import { AdminGymsHealthAlertsMonitoringReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/admin-gyms-health-alerts-monitoring-read.repository';
import { AdminGymsHealthAlertsMonitoringWriteRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/admin-gyms-health-alerts-monitoring-write.repository';
import { AdminGymsHealthAlertsMonitoringOrchestratorService } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-services/admin-gyms-health-alerts-monitoring-orchestrator.service';
import { AdminGymsHealthAlertsMonitoringQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-services/admin-gyms-health-alerts-monitoring-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [
    AdminGymsHealthAlertsMonitoringQueryController,
    AdminGymsHealthAlertsMonitoringCommandController,
  ],
  providers: [
    AdminGymsHealthAlertsMonitoringReadRepository,
    AdminGymsHealthAlertsMonitoringWriteRepository,
    AdminGymsHealthAlertsMonitoringQueryService,
    AdminGymsHealthAlertsMonitoringOrchestratorService,
  ],
})
export class GymsHealthAlertsMonitoringModule {}
