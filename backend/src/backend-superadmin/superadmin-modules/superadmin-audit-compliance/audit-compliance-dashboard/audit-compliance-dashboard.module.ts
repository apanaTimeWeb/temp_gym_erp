// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-audit-compliance/audit-compliance-dashboard (Rule 0A.2).
// FLOW: SuperadminAuditComplianceModule imports AuditComplianceDashboardModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminAuditComplianceDashboardQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-controllers/superadmin-audit-compliance-dashboard-query.controller';
import { SuperadminAuditComplianceDashboardReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-repositories/superadmin-audit-compliance-dashboard-read.repository';
import { SuperadminAuditComplianceDashboardQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-services/superadmin-audit-compliance-dashboard-query.service';

/** Autonomous read-only sub-module owning GET /api/v1/superadmin/compliance. */
@Module({
  controllers: [SuperadminAuditComplianceDashboardQueryController],
  providers: [
    SuperadminAuditComplianceDashboardReadRepository,
    SuperadminAuditComplianceDashboardQueryService,
  ],
})
export class AuditComplianceDashboardModule {}
