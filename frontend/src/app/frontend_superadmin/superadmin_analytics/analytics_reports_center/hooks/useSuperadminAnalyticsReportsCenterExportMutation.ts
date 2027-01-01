'use client';
// DATA FLOW: Reports export control -> mutation -> feature export API -> authoritative cache invalidation & toast.
// RESPONSIBILITY: Owns export-request lifecycle and single-intent UUIDv4 idempotency for Reports Center.
import { useMemo, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations as useFeedbackTranslations } from 'next-intl';
import { toast } from '@/lib/toast';
import { usePermissions } from '@/lib/usePermissions';

import { superadminReportsExportApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center_export.api';
import { SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center.query_keys';
import { SUPERADMIN_REPORTS_CENTER_TOAST_IDS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/constants/superadmin_analytics_reports_center.constants';
import {
  createSuperadminAnalyticsReportsCenterIdempotencyKey,
  resolveSuperadminAnalyticsReportsCenterFeedback,
  SuperadminAnalyticsReportsCenterDomainError,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterFeedback';

/**
 * Starts the documented async Reports export request and exposes pending state to the action trigger.
 */
export function useSuperadminAnalyticsReportsCenterExportMutation() {
  const feedback = useFeedbackTranslations('superadmin_analytics_reports');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scopedRootKey = useMemo(
    () => SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS.scoped({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const idempotencyKeyRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (idempotencyKey: string) => {
      const response = await superadminReportsExportApi.requestExport(idempotencyKey);
      if (!response.success) {
        if (typeof response.statusCode === 'number' && response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
          throw new SuperadminAnalyticsReportsCenterDomainError(response.message, response.statusCode);
        }
        throw new Error(response.message);
      }
      return response;
    },
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: scopedRootKey });
      if (response.message?.trim()) {
        toast.success(response.message, { id: SUPERADMIN_REPORTS_CENTER_TOAST_IDS.EXPORT });
      }
      idempotencyKeyRef.current = null;
    },
    onError: (error: unknown) => {
      toast.error(resolveSuperadminAnalyticsReportsCenterFeedback(error, feedback('errors.unexpected')), {
        id: SUPERADMIN_REPORTS_CENTER_TOAST_IDS.EXPORT,
      });
    },
  });

  const requestExport = () => {
    if (mutation.isPending) return Promise.resolve(null);
    idempotencyKeyRef.current ??= createSuperadminAnalyticsReportsCenterIdempotencyKey();
    return mutation.mutateAsync(idempotencyKeyRef.current);
  };

  return { requestExport, isRequesting: mutation.isPending };
}
