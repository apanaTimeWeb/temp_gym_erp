/** Canonical actor/tenant-scoped query keys for the Global Audit feature. */
export interface SuperadminAuditComplianceGlobalAuditScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminAuditComplianceGlobalAuditScopeKey(
  scope?: SuperadminAuditComplianceGlobalAuditScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_AUDIT_QUERY_KEYS = {
  all: ['superadmin_audit_compliance_global_audit'] as const,
  lists: () => ['superadmin_audit_compliance_global_audit', 'list'] as const,
  list: (params: Record<string, string>) => ['superadmin_audit_compliance_global_audit', 'list', params] as const,
  scopedAll: (scope?: SuperadminAuditComplianceGlobalAuditScope | string | null) =>
    [
      'superadmin_audit_compliance_global_audit',
      buildSuperadminAuditComplianceGlobalAuditScopeKey(scope),
    ] as const,
  scopedList: (
    scope: SuperadminAuditComplianceGlobalAuditScope | string | null | undefined,
    params: Record<string, string>,
  ) =>
    [
      'superadmin_audit_compliance_global_audit',
      buildSuperadminAuditComplianceGlobalAuditScopeKey(scope),
      'list',
      params,
    ] as const,
};
