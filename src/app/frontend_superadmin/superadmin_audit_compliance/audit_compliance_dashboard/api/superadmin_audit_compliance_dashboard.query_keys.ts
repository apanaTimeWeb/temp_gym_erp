/**
 * @description Central actor/tenant-scoped query-key registry for Audit & Compliance Dashboard.
 * @invariant Stable scoped keys isolate cache across session/tenant switches.
 */
export interface SuperadminAuditComplianceScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminAuditComplianceScopeKey(
  scope?: SuperadminAuditComplianceScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_AUDIT_COMPLIANCE_QUERY_KEYS = {
  all: ['superadmin_audit_compliance'] as const,
  overview: ['superadmin_audit_compliance', 'overview'] as const,
  scopedOverview: (scope?: SuperadminAuditComplianceScope | string | null) =>
    [
      'superadmin_audit_compliance',
      buildSuperadminAuditComplianceScopeKey(scope),
      'overview',
    ] as const,
} as const;
