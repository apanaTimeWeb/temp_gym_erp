// RESPONSIBILITY: Deterministic seed blueprint for global audit overview disposable DB tests (Rule 113).
// FLOW: Local PG verifier -> GLOBAL_AUDIT_SEED_EVENTS -> never imported in production.

/** Sample immutable audit log blueprint used only inside isolated test databases. */
export interface GlobalAuditSeedDescriptor {
  readonly actorRole: string;
  readonly action: string;
  readonly expectedSeverity: 'INFO' | 'WARNING' | 'CRITICAL';
}

/** Deterministic non-PII audit event scenarios covering all 3 actorType & severity levels. */
export const GLOBAL_AUDIT_SEED_EVENTS: readonly GlobalAuditSeedDescriptor[] = [
  { actorRole: 'SUPERADMIN', action: 'AUTH.SESSION.REVOKED', expectedSeverity: 'CRITICAL' },
  { actorRole: 'SYSTEM', action: 'SUBSCRIPTION.EXPIRY.WARNING', expectedSeverity: 'WARNING' },
  { actorRole: 'MANAGER', action: 'MEMBERS.RECORD.CREATED', expectedSeverity: 'INFO' },
];
