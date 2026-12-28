'use client';
// DATA FLOW: Export trigger -> single-intent UUIDv4 mutation -> cache invalidation & deduplicated toast.
// RESPONSIBILITY: Owns Global Audit CSV async export mutation and retry-safe Idempotency-Key lifecycle.
import { useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { usePermissions } from '@/lib/usePermissions';

import { superadminGlobalAuditExportApi } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview_export.api';
import { SUPERADMIN_AUDIT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview.query_keys';
import { SUPERADMIN_GLOBAL_AUDIT_TOAST_IDS } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/constants/superadmin_audit_compliance_global_audit_overview.constants';
import {
  createSuperadminAuditComplianceGlobalAuditOverviewIdempotencyKey,
  resolveSuperadminAuditComplianceGlobalAuditOverviewFeedback,
  sanitizeSuperadminAuditComplianceGlobalAuditMessage,
  SuperadminAuditComplianceGlobalAuditOverviewDomainError,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/utils/SuperadminAuditComplianceGlobalAuditOverviewFeedback';

/** Reuses one UUIDv4 key across retries and clears it only after an authoritative success response. */
export function useSuperadminAuditComplianceGlobalAuditOverviewExportMutation() {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    userId: user?.id ?? null,
    role: user?.role ?? null,
  };
  const t = useTranslations('superadmin_audit_compliance_global_audit');
  const idempotencyKeyRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      idempotencyKeyRef.current ??= createSuperadminAuditComplianceGlobalAuditOverviewIdempotencyKey();
      const response = await superadminGlobalAuditExportApi.requestExport(idempotencyKeyRef.current);
      if (!response.success) {
        if (typeof response.statusCode === 'number' && response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
          throw new SuperadminAuditComplianceGlobalAuditOverviewDomainError(
            sanitizeSuperadminAuditComplianceGlobalAuditMessage(
              response.message,
              response.statusCode,
              t('ui.export_failed_retry'),
            ),
            response.statusCode,
          );
        }
        throw new Error(t('ui.export_failed_retry'));
      }
      idempotencyKeyRef.current = null;
      return response;
    },
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_AUDIT_QUERY_KEYS.scopedAll(scope) });
      toast.success(response.message || t('ui.export_request_accepted'), {
        id: SUPERADMIN_GLOBAL_AUDIT_TOAST_IDS.EXPORT,
      });
    },
    onError: (error: unknown) => {
      toast.error(
        resolveSuperadminAuditComplianceGlobalAuditOverviewFeedback(error, t('ui.export_failed_retry')),
        { id: SUPERADMIN_GLOBAL_AUDIT_TOAST_IDS.EXPORT },
      );
    },
  });

  return {
    requestExport: () => {
      if (mutation.isPending) return Promise.resolve(null);
      return mutation.mutateAsync();
    },
    isRequesting: mutation.isPending,
    error: mutation.error,
    reset: mutation.reset,
  };
}
