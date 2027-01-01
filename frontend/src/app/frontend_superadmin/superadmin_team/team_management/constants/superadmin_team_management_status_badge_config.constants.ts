// RESPONSIBILITY: Owns status-to-semantic-token mapping for the team feature only; no cross-feature business registry.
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

/** Resolves this feature's business status to the global semantic badge tokens. */
export function getSuperadminTeamStatusBadgeClasses(status: string): string {
  return STATUS_BADGE_CLASSES[status] ?? 'bg-input text-text-secondary';
}

/** Canonical business/status literals for this feature. */
export const SUPERADMIN_TEAM_STATUS_CODES = Object.freeze({
  ACTIVE: 'ACTIVE',
  DISABLED: 'DISABLED',
} as const);
