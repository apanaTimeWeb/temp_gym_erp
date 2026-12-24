// RESPONSIBILITY: Local self-contained redacted Markdown RAG projection mapper for audit logs (?format=rag).
// FLOW: QueryService -> formatAuditLogsAsRag() -> text/markdown response.

import type {
  AuditLogPaginationMeta,
  AuditLogView,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-types/admin-security-audit-logs-explorer.types';

export function formatAuditLogsAsRag(rows: readonly AuditLogView[], meta: AuditLogPaginationMeta): string {
  return [
    `# Audit Logs (${rows.length} of ${meta.total}, page ${meta.page}/${Math.max(1, meta.totalPages)})`,
    '',
    ...rows.map(
      (r) => `- [${r.severity}] ${r.timestamp} actor=${r.actor}(${r.actorRole}) action=${r.action} entity=${r.entityType}:${r.entityId}`,
    ),
  ].join('\n');
}
