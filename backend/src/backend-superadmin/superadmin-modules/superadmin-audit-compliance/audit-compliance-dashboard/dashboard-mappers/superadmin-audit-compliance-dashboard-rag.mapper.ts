// RESPONSIBILITY: Projects compliance overview into compact PII-free RAG markdown (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapComplianceOverviewToRag() -> text/markdown.

import type { SuperadminAuditComplianceWire } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-types/superadmin-audit-compliance-dashboard.types';

/** Projects compliance dashboard metrics into token-efficient RAG markdown without raw tax IDs or owner PII. */
export function mapComplianceOverviewToRag(payload: SuperadminAuditComplianceWire): string {
  const header = [
    '# Audit & Compliance Dashboard',
    `registeredTenants=${payload.summary.registeredTenants} | missingTaxDetails=${payload.summary.missingTaxDetails} | documentsExpiring=${payload.summary.documentsExpiring} | openComplianceTasks=${payload.summary.openComplianceTasks}`,
  ];
  const regionLines = payload.regions.map(
    (r) =>
      `- Region ${r.region} | registered=${r.registered} | missing=${r.missing} | taxRate=${r.taxRate}% | status=${r.status}`,
  );
  const docLines = payload.documents.map(
    (d) =>
      `- Doc ${d.tenant} | ${d.document} | status=${d.status} | expires=${d.expires ?? 'none'}`,
  );
  return [...header, ...regionLines, ...docLines].join('\n');
}
