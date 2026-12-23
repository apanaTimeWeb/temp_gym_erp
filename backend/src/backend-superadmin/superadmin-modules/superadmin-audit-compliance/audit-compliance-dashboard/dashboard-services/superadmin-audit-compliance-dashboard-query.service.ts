// RESPONSIBILITY: Coordinates parallel read-only compliance queries and pure domain-to-wire mapping (Rule 12).
// FLOW: QueryController -> QueryService -> ReadRepository (Promise.all) -> Mapper -> SuperadminAuditComplianceWire.

import { Injectable } from '@nestjs/common';

import { SuperadminAuditComplianceDashboardMapper } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-mappers/superadmin-audit-compliance-dashboard.mapper';
import { SuperadminAuditComplianceDashboardReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-repositories/superadmin-audit-compliance-dashboard-read.repository';

import type { SuperadminAuditComplianceWire } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-types/superadmin-audit-compliance-dashboard.types';

/** Read-only service returning real platform compliance readiness metrics. */
@Injectable()
export class SuperadminAuditComplianceDashboardQueryService {
  constructor(private readonly readRepo: SuperadminAuditComplianceDashboardReadRepository) {}

  /** Aggregates summary KPIs, regional GST coverage, and compliance document rows. */
  async getComplianceOverview(): Promise<SuperadminAuditComplianceWire> {
    const [summary, taxRate, regions, documents] = await Promise.all([
      this.readRepo.getSummary(),
      this.readRepo.getConfiguredTaxRate(),
      this.readRepo.getRegions(),
      this.readRepo.getDocuments(),
    ]);
    return SuperadminAuditComplianceDashboardMapper.toWire(
      SuperadminAuditComplianceDashboardMapper.toDomain(summary, regions, documents, taxRate),
    );
  }
}
