// RESPONSIBILITY: Declares raw SQL row and wire response types for audit-compliance-dashboard (Rule 0A.2 #7).
// FLOW: ReadRepository -> raw typed rows -> Mapper -> SuperadminAuditComplianceWire matching FE schema 1:1.

import type {
  ComplianceDocumentStatus,
  ComplianceRegionStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-constants/superadmin-audit-compliance-dashboard.constants';

/** Raw summary aggregate row from MASTER_DB compliance query. */
export interface RawComplianceSummaryRow {
  readonly registered_tenants: number | string;
  readonly missing_tax_details: number | string;
  readonly documents_expiring: number | string;
  readonly open_compliance_tasks: number | string;
}

/** Raw regional coverage row grouped by trimmed platform_gyms.state. */
export interface RawComplianceRegionRow {
  readonly region: string;
  readonly registered: number | string;
  readonly missing: number | string;
}

/** Raw document row emitted from GST registrations + expiring subscription contracts UNION ALL. */
export interface RawComplianceDocumentRow {
  readonly tenant: string | null;
  readonly document: string;
  readonly status: string;
  readonly expires: string | null;
}

/** Wire-format summary matching FE SuperadminAuditComplianceResponseSchema.summary 1:1. */
export interface ComplianceSummaryWire {
  readonly registeredTenants: number;
  readonly missingTaxDetails: number;
  readonly documentsExpiring: number;
  readonly openComplianceTasks: number;
}

/** Wire-format region row matching FE SuperadminAuditComplianceResponseSchema.regions[] 1:1. */
export interface ComplianceRegionWire {
  readonly region: string;
  readonly registered: number;
  readonly missing: number;
  readonly taxRate: number;
  readonly status: ComplianceRegionStatus;
}

/** Wire-format document row matching FE SuperadminAuditComplianceResponseSchema.documents[] 1:1. */
export interface ComplianceDocumentWire {
  readonly tenant: string;
  readonly document: string;
  readonly status: ComplianceDocumentStatus;
  readonly expires: string | null;
}

/** Wire-format response matching FE SuperadminAuditComplianceResponseSchema 1:1. */
export interface SuperadminAuditComplianceWire {
  readonly summary: ComplianceSummaryWire;
  readonly regions: ComplianceRegionWire[];
  readonly documents: ComplianceDocumentWire[];
}
