// RESPONSIBILITY: Declares filter, raw SQL row, pagination meta, and wire response types for global audit logs (Rule 0A.2 #7).
// FLOW: ReadRepository -> RawGlobalAuditRow -> Mapper -> GlobalAuditLogWire matching FE AuditLogSchema 1:1.

import type {
  GlobalAuditActorRole,
  GlobalAuditActorType,
  GlobalAuditActorTypeFilter,
  GlobalAuditSeverity,
  GlobalAuditSeverityFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-constants/superadmin-audit-compliance-global-audit-overview.constants';

/** Normalized repository query filter. */
export interface GlobalAuditFilter {
  readonly search?: string;
  readonly severity: GlobalAuditSeverityFilter;
  readonly actorType: GlobalAuditActorTypeFilter;
  readonly page: number;
  readonly limit: number;
}

/** Raw PostgreSQL row joined from immutable audit_logs, users, and platform_gyms. */
export interface RawGlobalAuditRow {
  readonly id: string;
  readonly created_at: Date | string;
  readonly actor_id: string;
  readonly actor_name: string | null;
  readonly actor_role: string;
  readonly gym_id: string | null;
  readonly gym_name: string | null;
  readonly action: string;
  readonly entity_type: string;
  readonly entity_id: string;
  readonly ip_address: string | null;
  readonly correlation_id: string | null;
  readonly derived_actor_type: GlobalAuditActorType;
  readonly derived_severity: GlobalAuditSeverity;
}

/** Strict list meta matching FE SuperadminAuditComplianceGlobalAuditListMetaSchema (totalPages >= 1). */
export interface GlobalAuditListMetaWire {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

/** Wire audit log record matching FE AuditLogSchema 1:1 (zero raw JSON secrets/email PII). */
export interface GlobalAuditLogWire {
  readonly id: string;
  readonly timestamp: string;
  readonly actor: string;
  readonly actorRole?: GlobalAuditActorRole;
  readonly tenantId?: string;
  readonly tenantName?: string;
  readonly actorType: GlobalAuditActorType;
  readonly action: string;
  readonly resource: string;
  readonly resourceId: string;
  readonly details: string;
  readonly ipAddress: string;
  readonly sessionId?: string;
  readonly severity: GlobalAuditSeverity;
}
