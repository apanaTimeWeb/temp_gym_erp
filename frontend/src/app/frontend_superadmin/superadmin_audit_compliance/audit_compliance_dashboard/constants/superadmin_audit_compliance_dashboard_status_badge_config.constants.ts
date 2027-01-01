// RESPONSIBILITY: Owns status-to-semantic-token badge mapping for audit_compliance_dashboard only.

const STATUS_BADGE_CLASSES: Record<string, string> = {
  ACTIVE: 'bg-success-bg text-success-text',
  APPROVED: 'bg-success-bg text-success-text',
  ENABLED: 'bg-success-bg text-success-text',
  HEALTHY: 'bg-success-bg text-success-text',
  RESOLVED: 'bg-success-bg text-success-text',
  SUCCESS: 'bg-success-bg text-success-text',
  CONNECTED: 'bg-success-bg text-success-text',
  DELIVERED: 'bg-success-bg text-success-text',
  VALID: 'bg-success-bg text-success-text',
  READY: 'bg-success-bg text-success-text',
  DISABLED: 'bg-danger-bg text-danger-text',
  FAILED: 'bg-danger-bg text-danger-text',
  HIGH: 'bg-danger-bg text-danger-text',
  REVOKED: 'bg-danger-bg text-danger-text',
  DEGRADED: 'bg-warning-bg text-warning-text',
  PENDING: 'bg-warning-bg text-warning-text',
  WAITING: 'bg-warning-bg text-warning-text',
  WARNING: 'bg-warning-bg text-warning-text',
  MEDIUM: 'bg-warning-bg text-warning-text',
  EXPIRING: 'bg-warning-bg text-warning-text',
  ATTENTION: 'bg-warning-bg text-warning-text',
  EXPORT_READY: 'bg-success-bg text-success-text',
  AWAITING_APPROVAL: 'bg-warning-bg text-warning-text',
  PURGE_SCHEDULED: 'bg-danger-bg text-danger-text',
};

/** Resolves business compliance status values to semantic Tailwind v4 tokens. */
export function getSuperadminAuditComplianceStatusBadgeClasses(status: string): string {
  return STATUS_BADGE_CLASSES[status] ?? 'bg-input text-text-secondary';
}

export const SUPERADMIN_AUDIT_COMPLIANCE_REGION_STATUS_CODES = {
  READY: 'READY',
  ATTENTION: 'ATTENTION',
} as const;

export const SUPERADMIN_AUDIT_COMPLIANCE_DOCUMENT_STATUS_CODES = {
  VALID: 'VALID',
  EXPIRING: 'EXPIRING',
} as const;
