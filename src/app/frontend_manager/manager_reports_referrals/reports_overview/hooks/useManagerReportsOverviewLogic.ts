// DATA FLOW: URL parameters and user input → derived module state → consuming module-owned UI.
// RESPONSIBILITY: Orchestrates Manager Reports URL/tab state and summary query state; no synchronous export/download flow exists for the Manager role.
'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { ManagerReportsOverviewApi } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.api';
import { ManagerReportsOverviewQueryKeys } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.query_keys';
import { useManagerReportsOverviewSummaryQuery } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewSummaryQuery';
import { useManagerReportsOverviewUiStore } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/state/useManagerReportsOverviewUiStore';
import type { ReportExportRequest } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview.types';
import type { ManagerReportsOverviewViewModel } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview_view_model.types';

/**
 * @description Coordinates Manager Reports summary state, URL-backed date range, tab selection, async export mutation, and reload behavior.
 * @dependencies Uses only Manager Reports API/UI/query state plus TanStack Query, idempotency, and Next.js navigation infrastructure.
 * @edge-case Preserves active range in URL, reuses intent idempotency key on retry, and invalidates Manager Reports queries on reload.
 */
export function useManagerReportsOverviewLogic(): ManagerReportsOverviewViewModel {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const ui = useManagerReportsOverviewUiStore();
  const exportKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const dateRange = searchParams.get('range') || 'this_month';
  const setDateRange = useCallback((value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'this_month') params.set('range', value); else params.delete('range');
    router.push(`?${params.toString()}`, { scroll: false });
  }, [router, searchParams]);
  const summaryQuery = useManagerReportsOverviewSummaryQuery(dateRange);
  const exportMutation = useMutation({
    mutationFn: async ({ payload, idempotencyKey }: { payload: ReportExportRequest; idempotencyKey: string }) => {
      const response = await ManagerReportsOverviewApi.exportReportsReport(payload, idempotencyKey);
      if (!response.success) {
        const detail = response.validationErrors?.[0]?.message || response.message || 'Unable to export report';
        throw new ManagerInfrastructureDomainError(detail);
      }
      return response;
    },
    onSuccess: (response) => {
      exportKeyRef.current = null;
      ManagerInfrastructureShowSuccessToast(response.message, 'manager-reports-export-success');
    },
    onError: (err) => ManagerInfrastructureShowErrorToast(err, 'manager-reports-export-error'),
  });
  const exportReport = useCallback(async (payload: ReportExportRequest) => {
    const fingerprint = JSON.stringify(payload);
    const current = exportKeyRef.current;
    const idempotencyKey = current?.fingerprint === fingerprint ? current.key : ManagerInfrastructureIdempotency();
    exportKeyRef.current = { fingerprint, key: idempotencyKey };
    return exportMutation.mutateAsync({ payload, idempotencyKey });
  }, [exportMutation]);
  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ManagerReportsOverviewQueryKeys.all });
  }, [queryClient]);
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
