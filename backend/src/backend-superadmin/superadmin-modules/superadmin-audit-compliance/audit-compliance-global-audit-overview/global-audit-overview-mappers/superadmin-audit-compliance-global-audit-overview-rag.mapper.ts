// RESPONSIBILITY: Projects global audit rows into compact PII/IP-free RAG markdown (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapGlobalAuditToRag() -> text/markdown.

import type { GlobalAuditLogWire } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-types/superadmin-audit-compliance-global-audit-overview.types';

/** Projects audit ledger rows into token-efficient RAG markdown omitting IP addresses and email PII. */
export function mapGlobalAuditToRag(items: readonly GlobalAuditLogWire[]): string {
  if (items.length === 0) {
    return '# Global Audit Logs\nNo audit log events match the selected filters.';
  }
  const rows = items.map(
    (item) =>
      `- ${item.timestamp} | ${item.severity} | ${item.actorType} | ${item.action} | resource=${item.resource} (${item.resourceId})${item.tenantName ? ` | gym=${item.tenantName}` : ''}`,
  );
  return ['# Global Audit Logs', ...rows].join('\n');
}
