// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-audit-compliance (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminAuditComplianceModule -> mounts dashboard & global-audit-overview.

import { Module } from '@nestjs/common';

import { AuditComplianceDashboardModule } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/audit-compliance-dashboard.module';
import { AuditComplianceGlobalAuditOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/audit-compliance-global-audit-overview.module';

/** Pure aggregator module for superadmin-audit-compliance (zero unnecessary exports). */
@Module({
  imports: [AuditComplianceDashboardModule, AuditComplianceGlobalAuditOverviewModule],
})
export class SuperadminAuditComplianceModule {}
