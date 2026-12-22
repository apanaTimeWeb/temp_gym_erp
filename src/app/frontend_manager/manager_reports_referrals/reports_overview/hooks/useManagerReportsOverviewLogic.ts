// DATA FLOW: URL parameters, scoped session identity, and user input → TanStack Query/Mutation + Zustand UI store → module-owned UI.
// RESPONSIBILITY: Orchestrates Manager Reports URL/tab state, scoped summary query reload, and idempotent async report export mutation.
'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerReportsOverviewApi } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.api';
import { ManagerReportsOverviewQueryKeys } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.query_keys';
import { useManagerReportsOverviewSummaryQuery } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewSummaryQuery';
import { useManagerReportsOverviewUiStore } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/state/useManagerReportsOverviewUiStore';
import type { ReportExportRequest } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview.types';
import type { ManagerReportsOverviewViewModel } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview_view_model.types';
import { ManagerReportsOverviewDomainError } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewDomainError';
import {
  showManagerReportsOverviewErrorToast,
  showManagerReportsOverviewSuccessToast,
} from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewErrorToast';
import { createManagerReportsOverviewIdempotencyKey } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewIdempotency';

/**
 * @description Coordinates Manager Reports summary state, URL-backed date range, tab selection, async export mutation, and scoped reload behavior.
 * @dependencies Uses only Manager Reports API/UI/query/util state plus TanStack Query, usePermissions, and Next.js navigation infrastructure.
 * @edge-case Preserves active range in URL, reuses intent idempotency key on retry, and invalidates only the active tenant/branch/user cache scope on reload.
 */
export function useManagerReportsOverviewLogic(): ManagerReportsOverviewViewModel {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const ui = useManagerReportsOverviewUiStore();
  const exportKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const tenantId = user?.tenantId ?? null;
  const branchId = null;
  const userId = user?.id ?? null;
  const dateRange = searchParams.get('range') || 'this_month';

  const setDateRange = useCallback((value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'this_month') params.set('range', value);
    else params.delete('range');
    router.push(`?${params.toString()}`, { scroll: false });
  }, [router, searchParams]);

  const summaryQuery = useManagerReportsOverviewSummaryQuery(dateRange);

  const exportMutation = useMutation({
    mutationFn: async ({ payload, idempotencyKey }: { payload: ReportExportRequest; idempotencyKey: string }) => {
      const response = await ManagerReportsOverviewApi.exportReportsReport(payload, idempotencyKey);
      if (!response.success) {
        const detail = response.validationErrors?.[0]?.message || response.message || t('ERROR_EXPORT_FALLBACK');
        throw new ManagerReportsOverviewDomainError(detail, {
          statusCode: response.statusCode,
          errorCode: response.errorCode,
        });
      }
      return response;
    },
    onSuccess: (response) => {
      exportKeyRef.current = null;
      showManagerReportsOverviewSuccessToast(response.message, 'manager-reports-export-success');
    },
    onError: (err) => {
      showManagerReportsOverviewErrorToast(err, 'manager-reports-export-error', t('ERROR_EXPORT_FALLBACK'));
    },
  });

  const exportReport = useCallback(async (payload: ReportExportRequest) => {
    const fingerprint = JSON.stringify(payload);
    const current = exportKeyRef.current;
    const idempotencyKey = current?.fingerprint === fingerprint ? current.key : createManagerReportsOverviewIdempotencyKey();
    exportKeyRef.current = { fingerprint, key: idempotencyKey };
    return exportMutation.mutateAsync({ payload, idempotencyKey });
  }, [exportMutation]);

  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ManagerReportsOverviewQueryKeys.scopedAll({ tenantId, branchId, userId }),
    });
  }, [queryClient, tenantId, branchId, userId]);

  return {
    tab: ui.tab,
    setTab: ui.setTab,
    dateRange,
    setDateRange,
    summary: summaryQuery.data ?? null,
    isPending: summaryQuery.isPending,
    isFetching: summaryQuery.isFetching,
    isError: summaryQuery.isError,
    reload,
    exportReport,
    isExporting: exportMutation.isPending,
  };
}
