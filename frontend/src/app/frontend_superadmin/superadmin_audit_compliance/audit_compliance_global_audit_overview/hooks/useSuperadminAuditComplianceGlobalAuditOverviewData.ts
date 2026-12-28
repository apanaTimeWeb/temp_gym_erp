'use client';
// DATA FLOW: URL filter/page state -> TanStack Query fetchGlobalLogs -> paginated logs + meta.
// RESPONSIBILITY: Owns server-state audit log query with keepPreviousData and layered error classification.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { auditLogsApi } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview.api';
import {
  buildSuperadminAuditComplianceGlobalAuditScopeKey,
  SUPERADMIN_AUDIT_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview.query_keys';
import { SUPERADMIN_AUDIT_FILTER_ALL } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/constants/superadmin_audit_compliance_global_audit_overview.constants';
import {
  sanitizeSuperadminAuditComplianceGlobalAuditMessage,
  SuperadminAuditComplianceGlobalAuditOverviewDomainError,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/utils/SuperadminAuditComplianceGlobalAuditOverviewFeedback';

import type { AuditLog } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview.types';
import type {
  AuditActorFilter,
  AuditSeverityFilter,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview_filter.types';

/**
 * Fetches paginated audit logs from `/api/v1/superadmin/audit-logs` with actor/tenant-scoped cache isolation.
 */
export function useSuperadminAuditComplianceGlobalAuditOverviewData(
  search: string,
  severity: AuditSeverityFilter,
  actorType: AuditActorFilter,
  currentPage: number,
  pageSize: number,
) {
  const t = useTranslations('superadmin_audit_compliance_global_audit');
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.tenantId, user?.id, user?.role],
  );
  const scopeKey = buildSuperadminAuditComplianceGlobalAuditScopeKey(scope);

  const queryParams = useMemo(
    () => ({
      page: String(currentPage),
      limit: String(pageSize),
      ...(search ? { search } : {}),
      ...(severity !== SUPERADMIN_AUDIT_FILTER_ALL ? { severity } : {}),
      ...(actorType !== SUPERADMIN_AUDIT_FILTER_ALL ? { actorType } : {}),
    }),
    [search, severity, actorType, currentPage, pageSize],
  );

  const query = useQuery({
    queryKey: SUPERADMIN_AUDIT_QUERY_KEYS.scopedList(scope, queryParams),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === scopeKey ? previousData : undefined,
    queryFn: async () => {
      const response = await auditLogsApi.fetchGlobalLogs(queryParams);
      if (!response.success || !response.data) {
        if (
          !response.success &&
          typeof response.statusCode === 'number' &&
          response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR
        ) {
          throw new SuperadminAuditComplianceGlobalAuditOverviewDomainError(
            sanitizeSuperadminAuditComplianceGlobalAuditMessage(
              response.message,
              response.statusCode,
              t('ui.global_audit_logs_unavailable_repair'),
            ),
            response.statusCode,
          );
        }
        throw new Error(t('ui.global_audit_logs_unavailable_repair'));
      }
      return response;
    },
  });

  const logs: AuditLog[] = query.data?.data ?? [];
  const total = query.data?.meta.total ?? 0;

  return {
    queryParams,
    logs,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    isPending: query.isPending,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}
