// RESPONSIBILITY: Pure framework-free domain model and role normalization for global audit logs (Rule 89).
// FLOW: Mapper converts RawGlobalAuditRow -> GlobalAuditDomainModel -> GlobalAuditLogWire.

import type {
  GlobalAuditActorRole,
  GlobalAuditActorType,
  GlobalAuditSeverity,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-constants/superadmin-audit-compliance-global-audit-overview.constants';

/** Pure immutable audit event snapshot isolating ledger from ORM/Express. */
export interface GlobalAuditDomainModel {
  readonly id: string;
  readonly timestampIso: string;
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

/** Maps backend DB role strings safely to frontend AuditActorRole enum (omits SYSTEM/unknown). */
export function normalizeAuditActorRole(rawRole: string): GlobalAuditActorRole | undefined {
  const upper = rawRole.trim().toUpperCase();
  if (upper === 'SUPERADMIN') return 'SUPERADMIN';
  if (upper === 'ADMIN') return 'ADMIN';
  if (upper === 'MANAGER' || upper === 'TRAINER' || upper === 'STAFF') return 'STAFF';
  if (upper === 'MEMBER') return 'MEMBER';
  return undefined;
}
