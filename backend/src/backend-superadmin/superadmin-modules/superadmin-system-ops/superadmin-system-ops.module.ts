// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-system-ops (Rule 0A.2).
// FLOW: BackendSuperadminModule -> SuperadminSystemOpsModule -> active child modules (zero exports).

import { Module } from '@nestjs/common';

import { SystemOpsBackupsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/system-ops-backups.module';
import { SystemOpsCacheManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/system-ops-cache-management.module';
import { SystemOpsInfrastructureModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/system-ops-infrastructure.module';
import { SystemOpsJobsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/system-ops-jobs.module';
import { SystemOpsMigrationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/system-ops-migrations.module';
import { SystemOpsOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/system-ops-overview.module';

/** Pure aggregator module mounting verified superadmin-system-ops submodules (6/6 COMPLETE). */
@Module({
  imports: [
    SystemOpsBackupsModule,
    SystemOpsCacheManagementModule,
    SystemOpsInfrastructureModule,
    SystemOpsJobsModule,
    SystemOpsMigrationsModule,
    SystemOpsOverviewModule,
  ],
})
export class SuperadminSystemOpsModule {}
