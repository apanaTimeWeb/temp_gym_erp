// RESPONSIBILITY: Pure framework-free domain model for compliance readiness overview (Rule 89).
// FLOW: Mapper converts raw PostgreSQL rows -> AuditComplianceDomainModel -> wire DTO.

import type {
  ComplianceDocumentStatus,
  ComplianceRegionStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-constants/superadmin-audit-compliance-dashboard.constants';

/** Pure regional tax completeness snapshot. */
export interface ComplianceRegionDomainModel {
  readonly region: string;
  readonly registered: number;
  readonly missing: number;
  readonly taxRate: number;
  readonly status: ComplianceRegionStatus;
}

/** Pure compliance document snapshot (zero raw tax identifiers). */
export interface ComplianceDocumentDomainModel {
  readonly tenant: string;
  readonly document: string;
  readonly status: ComplianceDocumentStatus;
  readonly expires: string | null;
}

/** Pure root compliance readiness snapshot isolating domain from ORM/Express. */
export interface AuditComplianceDomainModel {
  readonly registeredTenants: number;
  readonly missingTaxDetails: number;
  readonly documentsExpiring: number;
  readonly openComplianceTasks: number;
  readonly regions: readonly ComplianceRegionDomainModel[];
  readonly documents: readonly ComplianceDocumentDomainModel[];
}
