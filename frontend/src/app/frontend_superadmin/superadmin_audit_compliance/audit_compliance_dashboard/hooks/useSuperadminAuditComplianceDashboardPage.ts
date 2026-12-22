'use client';
// DATA FLOW: Session scope & API (fetchComplianceOverview) -> TanStack Query -> typed summary/regions/documents + error/retry controls.
// RESPONSIBILITY: Owns actor/tenant-scoped server-state lifecycle and safe error classification for Audit & Compliance Dashboard.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';

import { usePermissions } from '@/lib/usePermissions';

import { fetchComplianceOverview } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/api/superadmin_audit_compliance_dashboard.api';
import {
  buildSuperadminAuditComplianceScopeKey,
  SUPERADMIN_AUDIT_COMPLIANCE_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/api/superadmin_audit_compliance_dashboard.query_keys';
import {
  sanitizeSuperadminAuditComplianceMessage,
  SuperadminAuditComplianceDashboardDomainError,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFeedback';

/**
 * Queries the compliance overview endpoint under the active actor/tenant scope with scope-safe placeholderData.
 */
export function useSuperadminAuditComplianceDashboardPage() {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  const scopeKey = useMemo(
    () => buildSuperadminAuditComplianceScopeKey(scope),
    [scope],
  );

  const query = useQuery({
    queryKey: SUPERADMIN_AUDIT_COMPLIANCE_QUERY_KEYS.scopedOverview(scope),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === scopeKey ? previousData : undefined,
    queryFn: async () => {
      const response = await fetchComplianceOverview();
      if (!response.success) {
        if (typeof response.statusCode === 'number' && response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
          throw new SuperadminAuditComplianceDashboardDomainError(response.message, response.statusCode);
        }
        throw new Error(
          sanitizeSuperadminAuditComplianceMessage(
            response.message,
            response.statusCode,
            'Failed to load compliance overview',
          ),
        );
      }
      return response;
    },
  });

  return {
    data: query.data?.data ?? null,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
