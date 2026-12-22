// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerInquiriesPipelineApi } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.api';
import { ManagerInquiriesPipelineQueryKeys, type InquiriesQueryTenantScope } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.query_keys';
import type { Inquiry, InquiryStats } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline.types';
import { ManagerInquiriesPipelineDomainError } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineDomainError';

const INQUIRIES_STALE_TIME_MS = 60_000;
const INQUIRIES_GC_TIME_MS = 300_000;

function isSameScope(previousKey: readonly unknown[] | undefined, nextScope: readonly unknown[]): boolean {
  if (!previousKey || previousKey.length < nextScope.length) return false;
  return nextScope.every((segment, index) => Object.is(previousKey[index], segment));
}

function useInquiriesScope(): InquiriesQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

/**
 * @description Coordinates tenant-, branch-, and user-scoped paginated inquiries queries via ManagerInquiriesPipelineApi.
 * @dependencies Uses ManagerInquiriesPipelineApi, ManagerInquiriesPipelineQueryKeys, usePermissions(), and ManagerInquiriesPipelineDomainError.
 * @edge-case Scope-guards placeholderData and throws ManagerInquiriesPipelineDomainError on !response.success.
 */
export function useInquiriesQuery(params: Record<string, string>) {
  const scope = useInquiriesScope();
  const scopedPrefix = ManagerInquiriesPipelineQueryKeys.scopedAll(scope);

  return useQuery({
    queryKey: ManagerInquiriesPipelineQueryKeys.list(params, scope),
    queryFn: async () => {
      const res = await ManagerInquiriesPipelineApi.fetchInquiries(params);
      if (!res.success) {
        throw new ManagerInquiriesPipelineDomainError(
          res.message || 'Unable to load inquiries',
          res.validationErrors,
          res.statusCode,
        );
      }
      return { inquiries: (res.data?.inquiries ?? []) as Inquiry[], total: res.data?.total ?? 0 };
    },
    staleTime: INQUIRIES_STALE_TIME_MS,
    gcTime: INQUIRIES_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameScope(previousQuery?.queryKey, scopedPrefix) ? previousData : undefined,
  });
}

/**
 * @description Coordinates tenant-, branch-, and user-scoped inquiry KPI statistics via ManagerInquiriesPipelineApi.
 * @dependencies Uses ManagerInquiriesPipelineApi, ManagerInquiriesPipelineQueryKeys, usePermissions(), and ManagerInquiriesPipelineDomainError.
 * @edge-case Throws ManagerInquiriesPipelineDomainError on !response.success so real API failures surface without fallback data.
 */
export function useInquiryStatsQuery(params?: Record<string, string>) {
  const scope = useInquiriesScope();

  return useQuery({
    queryKey: ManagerInquiriesPipelineQueryKeys.stats(params, scope),
    queryFn: async () => {
      const res = await ManagerInquiriesPipelineApi.fetchInquiryStats(params);
      if (!res.success || !res.data) {
        throw new ManagerInquiriesPipelineDomainError(
          res.message || 'Unable to load inquiry statistics',
          res.success ? undefined : res.validationErrors,
          res.success ? undefined : res.statusCode,
        );
      }
      return res.data as InquiryStats;
    },
    staleTime: INQUIRIES_STALE_TIME_MS,
    gcTime: INQUIRIES_GC_TIME_MS,
  });
}

/**
 * @description Coordinates tenant-, branch-, and user-scoped inquiry plan options via ManagerInquiriesPipelineApi.
 * @dependencies Uses ManagerInquiriesPipelineApi, ManagerInquiriesPipelineQueryKeys, usePermissions(), and ManagerInquiriesPipelineDomainError.
 * @edge-case Throws ManagerInquiriesPipelineDomainError on !response.success.
 */
export function useInquiryPlansQuery() {
  const scope = useInquiriesScope();

  return useQuery({
    queryKey: ManagerInquiriesPipelineQueryKeys.plans(scope),
    queryFn: async () => {
      const res = await ManagerInquiriesPipelineApi.fetchInquiryPlans();
      if (!res.success) {
        throw new ManagerInquiriesPipelineDomainError(
          res.message || 'Unable to load plans',
          res.validationErrors,
          res.statusCode,
        );
      }
      return (res.data ?? []) as { name: string }[];
    },
    staleTime: INQUIRIES_STALE_TIME_MS,
    gcTime: INQUIRIES_GC_TIME_MS,
  });
}

/**
 * @description Coordinates tenant-, branch-, and user-scoped membership plan pricing snapshots for lead conversion.
 * @dependencies Uses ManagerInquiriesPipelineApi, ManagerInquiriesPipelineQueryKeys, usePermissions(), and ManagerInquiriesPipelineDomainError.
 * @edge-case Throws ManagerInquiriesPipelineDomainError on !response.success.
 */
export function useInquiryPlansSnapshotQuery() {
  const scope = useInquiriesScope();

  return useQuery({
    queryKey: ManagerInquiriesPipelineQueryKeys.plansSnapshot(scope),
    queryFn: async () => {
      const res = await ManagerInquiriesPipelineApi.fetchInquiryPlansSnapshot();
      if (!res.success) {
        throw new ManagerInquiriesPipelineDomainError(
          res.message || 'Unable to load plan pricing',
          res.validationErrors,
          res.statusCode,
        );
      }
      return (res.data ?? []) as unknown[];
    },
    staleTime: INQUIRIES_STALE_TIME_MS,
    gcTime: INQUIRIES_GC_TIME_MS,
  });
}
