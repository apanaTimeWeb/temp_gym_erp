'use client';
// DATA FLOW: API (fetchComplianceOverview) -> TanStack Query -> typed summary/regions/documents + error/retry controls.
// RESPONSIBILITY: Owns server-state lifecycle and layered error classification for Audit & Compliance Dashboard.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';

import { fetchComplianceOverview } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/api/superadmin_audit_compliance_dashboard.api';
import { SUPERADMIN_AUDIT_COMPLIANCE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/api/superadmin_audit_compliance_dashboard.query_keys';
import { SuperadminAuditComplianceDashboardDomainError } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFeedback';

/**
 * Queries the compliance overview endpoint and preserves cache stability via keepPreviousData.
 */
export function useSuperadminAuditComplianceDashboardPage() {
  const query = useQuery({
    queryKey: SUPERADMIN_AUDIT_COMPLIANCE_QUERY_KEYS.overview,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await fetchComplianceOverview();
      if (!response.success) {
        if (typeof response.statusCode === 'number' && response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
          throw new SuperadminAuditComplianceDashboardDomainError(response.message, response.statusCode);
        }
        throw new Error(response.message || 'Failed to load compliance overview');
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
