// RESPONSIBILITY: Pure mapper converting RawGlobalAuditRow <-> DomainModel <-> GlobalAuditLogWire (Rule 89).
// FLOW: ReadRepository -> Mapper -> exact FE AuditLogSchema fields with ISO-8601 offset timestamps and zero secret/PII dumps.

import {
  normalizeAuditActorRole,
  type GlobalAuditDomainModel,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-domain/superadmin-audit-compliance-global-audit-overview.domain';

import type {
  GlobalAuditListMetaWire,
  GlobalAuditLogWire,
  RawGlobalAuditRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-types/superadmin-audit-compliance-global-audit-overview.types';

/** Pure mapper aligning immutable MASTER_DB.audit_logs rows with FE AuditLogSchema 1:1. */
export class SuperadminAuditComplianceGlobalAuditOverviewMapper {
  /** Converts raw SQL row into framework-free domain snapshot omitting raw old_value/new_value secrets. */
  static toDomain(row: RawGlobalAuditRow): GlobalAuditDomainModel {
    const createdAt = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
    const actorRole = normalizeAuditActorRole(row.actor_role);
    const tenantName = row.gym_name?.trim() || undefined;
    return {
      id: row.id,
      timestampIso: createdAt.toISOString(),
      actor: row.actor_name?.trim() || row.actor_id,
      ...(actorRole ? { actorRole } : {}),
      ...(row.gym_id ? { tenantId: row.gym_id } : {}),
      ...(tenantName ? { tenantName } : {}),
      actorType: row.derived_actor_type,
      action: row.action,
      resource: row.entity_type,
      resourceId: row.entity_id,
      details: `${row.action} on ${row.entity_type} (${row.entity_id})`,
      ipAddress: row.ip_address?.trim() || '—',
      ...(row.correlation_id ? { sessionId: row.correlation_id } : {}),
      severity: row.derived_severity,
    };
  }

  /** Serializes domain model to exact FE AuditLogSchema payload. */
  static toWire(model: GlobalAuditDomainModel): GlobalAuditLogWire {
    return {
      id: model.id,
      timestamp: model.timestampIso,
      actor: model.actor,
      ...(model.actorRole ? { actorRole: model.actorRole } : {}),
      ...(model.tenantId ? { tenantId: model.tenantId } : {}),
      ...(model.tenantName ? { tenantName: model.tenantName } : {}),
      actorType: model.actorType,
      action: model.action,
      resource: model.resource,
      resourceId: model.resourceId,
      details: model.details,
      ipAddress: model.ipAddress,
      ...(model.sessionId ? { sessionId: model.sessionId } : {}),
      severity: model.severity,
    };
  }

  /** Builds pagination meta strictly matching FE SuperadminAuditComplianceGlobalAuditListMetaSchema (totalPages >= 1). */
  static buildListMeta(total: number, page: number, limit: number): GlobalAuditListMetaWire {
    const safeTotal = Math.max(0, Math.trunc(total));
    const safeLimit = Math.max(1, Math.trunc(limit));
    const totalPages = Math.max(1, Math.ceil(safeTotal / safeLimit));
    const safePage = Math.min(Math.max(1, Math.trunc(page)), totalPages);
    return {
      total: safeTotal,
      page: safePage,
      limit: safeLimit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    };
  }
}
