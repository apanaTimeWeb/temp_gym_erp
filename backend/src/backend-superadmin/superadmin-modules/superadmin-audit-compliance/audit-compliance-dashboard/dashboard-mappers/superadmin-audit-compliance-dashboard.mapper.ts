// RESPONSIBILITY: Pure mapper converting raw MASTER_DB compliance rows <-> DomainModel <-> wire response (Rule 89).
// FLOW: ReadRepository -> Mapper -> exact FE SuperadminAuditComplianceResponseSchema without leaking tax IDs.

import type { AuditComplianceDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-domain/superadmin-audit-compliance-dashboard.domain';
import type {
  RawComplianceDocumentRow,
  RawComplianceRegionRow,
  RawComplianceSummaryRow,
  SuperadminAuditComplianceWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-types/superadmin-audit-compliance-dashboard.types';

/** Pure mapper aligning MASTER_DB compliance aggregates with FE schema 1:1. */
export class SuperadminAuditComplianceDashboardMapper {
  /** Converts raw SQL aggregate rows into framework-free domain snapshot. */
  static toDomain(
    summary: RawComplianceSummaryRow,
    regions: readonly RawComplianceRegionRow[],
    documents: readonly RawComplianceDocumentRow[],
    configuredTaxRate: number,
  ): AuditComplianceDomainModel {
    const safeTaxRate =
      Number.isFinite(configuredTaxRate) && configuredTaxRate >= 0 && configuredTaxRate <= 100
        ? configuredTaxRate
        : 0;

    return {
      registeredTenants: Math.max(0, Math.trunc(Number(summary.registered_tenants))),
      missingTaxDetails: Math.max(0, Math.trunc(Number(summary.missing_tax_details))),
      documentsExpiring: Math.max(0, Math.trunc(Number(summary.documents_expiring))),
      openComplianceTasks: Math.max(0, Math.trunc(Number(summary.open_compliance_tasks))),
      regions: regions.map((row) => {
        const registered = Math.max(0, Math.trunc(Number(row.registered)));
        const missing = Math.max(0, Math.trunc(Number(row.missing)));
        return {
          region: row.region.trim() || 'Unspecified Region',
          registered,
          missing,
          taxRate: safeTaxRate,
          status: missing === 0 ? 'READY' : 'ATTENTION',
        };
      }),
      documents: documents.map((row) => ({
        tenant: row.tenant?.trim() || 'Unnamed Gym',
        document: row.document.trim(),
        status: row.status === 'EXPIRING' ? 'EXPIRING' : 'VALID',
        expires: row.expires?.trim() || null,
      })),
    };
  }

  /** Serializes domain model to exact FE SuperadminAuditComplianceResponseSchema payload. */
  static toWire(model: AuditComplianceDomainModel): SuperadminAuditComplianceWire {
    return {
      summary: {
        registeredTenants: model.registeredTenants,
        missingTaxDetails: model.missingTaxDetails,
        documentsExpiring: model.documentsExpiring,
        openComplianceTasks: model.openComplianceTasks,
      },
      regions: model.regions.map((region) => ({ ...region })),
      documents: model.documents.map((doc) => ({ ...doc })),
    };
  }
}
