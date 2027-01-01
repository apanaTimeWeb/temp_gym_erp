// RESPONSIBILITY: Pure mapper converting MASTER_DB.audit_logs rows into redacted, uppercase-severity API views.
// FLOW: QueryService -> mapAuditLog*() -> JSON or RAG mapper.

import {
  classifyAuditSeverity,
  redactAuditObject,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-domain/admin-security-audit-logs-explorer.domain';

import type {
  AuditLogDetailView,
  AuditLogPaginationMeta,
  AuditLogRawRow,
  AuditLogView,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-types/admin-security-audit-logs-explorer.types';

export function mapAuditLogRow(r: AuditLogRawRow): AuditLogView {
  return {
    id: r.id,
    timestamp: r.createdAt,
    action: r.action,
    actor: r.actorId,
    actorRole: r.actorRole,
    entityType: r.entityType,
    entityId: r.entityId,
    branchId: r.branchId ?? 'ALL',
    details: `${r.action} on ${r.entityType} (${r.entityId})`,
    severity: classifyAuditSeverity(r.action),
  };
}

export function mapAuditLogDetail(r: AuditLogRawRow): AuditLogDetailView {
  const before = redactAuditObject(r.oldValue);
  const after = redactAuditObject(r.newValue);
  return {
    ...mapAuditLogRow(r),
    metadata: { correlationId: r.correlationId, actorRole: r.actorRole },
    ...(r.ipAddress ? { ipAddress: r.ipAddress } : {}),
    ...(before ? { before } : {}),
    ...(after ? { after } : {}),
  };
}

export function buildAuditPaginationMeta(page: number, limit: number, total: number): AuditLogPaginationMeta {
  const safeTotal = Math.max(0, total);
  const totalPages = Math.ceil(safeTotal / Math.max(1, limit));
  return {
    page,
    limit,
    total: safeTotal,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1 && totalPages > 0,
  };
}
