// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-audit-compliance/audit-compliance-global-audit-overview (Rule 0A.2).
// FLOW: SuperadminAuditComplianceModule imports AuditComplianceGlobalAuditOverviewModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminAuditComplianceGlobalAuditOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-controllers/superadmin-audit-compliance-global-audit-overview-query.controller';
import { SuperadminAuditComplianceGlobalAuditOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-repositories/superadmin-audit-compliance-global-audit-overview-read.repository';
import { SuperadminAuditComplianceGlobalAuditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-services/superadmin-audit-compliance-global-audit-overview-query.service';

/** Autonomous read-only sub-module owning GET /api/v1/superadmin/audit-logs. */
@Module({
  controllers: [SuperadminAuditComplianceGlobalAuditOverviewQueryController],
  providers: [
    SuperadminAuditComplianceGlobalAuditOverviewReadRepository,
    SuperadminAuditComplianceGlobalAuditOverviewQueryService,
  ],
})
export class AuditComplianceGlobalAuditOverviewModule {}
