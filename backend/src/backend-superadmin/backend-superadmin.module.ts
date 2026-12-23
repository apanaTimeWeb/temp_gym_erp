// RESPONSIBILITY: Root role container module composing SuperadminCoreModule and active superadmin-modules (Rule 2).
// FLOW: AppModule imports BackendSuperadminModule -> mounts Wave 2A domains (gyms, team); 2B-2D plug in here.

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module';
import { SuperadminAccountModule } from '@/backend-superadmin/superadmin-modules/superadmin-account/superadmin-account.module';
import { SuperadminAffiliatesModule } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/superadmin-affiliates.module';
import { SuperadminAnalyticsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/superadmin-analytics.module';
import { SuperadminAuditComplianceModule } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/superadmin-audit-compliance.module';
import { SuperadminBillingModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/superadmin-billing.module';
import { SuperadminCommunicationModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/superadmin-communication.module';
import { SuperadminDashboardModule } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/superadmin-dashboard.module';
import { SuperadminGymsModule } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/superadmin-gyms.module';
import { SuperadminPlatformConfigurationModule } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/superadmin-platform-configuration.module';
import { SuperadminSupportModule } from '@/backend-superadmin/superadmin-modules/superadmin-support/superadmin-support.module';
import { SuperadminSystemOpsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/superadmin-system-ops.module';
import { SuperadminTeamModule } from '@/backend-superadmin/superadmin-modules/superadmin-team/superadmin-team.module';

/** Role module for backend-superadmin (Wave 2A: gyms + team; Wave 2B: account + affiliates + analytics + audit-compliance + billing + communication). */
@Module({
  imports: [
    SuperadminCoreModule,
    SuperadminAccountModule,
    SuperadminAffiliatesModule,
    SuperadminAnalyticsModule,
    SuperadminAuditComplianceModule,
    SuperadminBillingModule,
    SuperadminCommunicationModule,
    SuperadminDashboardModule,
    SuperadminGymsModule,
    SuperadminPlatformConfigurationModule,
    SuperadminSupportModule,
    SuperadminSystemOpsModule,
    SuperadminTeamModule,
  ],
  exports: [SuperadminGymsModule, SuperadminTeamModule],
})
export class BackendSuperadminModule {}
