// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInquiriesPipelineApi } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.api';
import { ManagerInquiriesPipelineQueryKeys } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/api/manager_inquiries_pipeline.query_keys';
import type { Inquiry, InquiryStats } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline.types';

const INQUIRIES_STALE_TIME_MS = 60_000;
const INQUIRIES_GC_TIME_MS = 300_000;

/**
 * @description Coordinates tenant- and user-scoped paginated inquiries queries via ManagerInquiriesPipelineApi.
 * @dependencies Uses ManagerInquiriesPipelineApi, ManagerInquiriesPipelineQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Preserves previous page/filter rows while refetching and throws ManagerInfrastructureDomainError on !response.success.
 */
export function useInquiriesQuery(params: Record<string, string>) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerInquiriesPipelineQueryKeys.list(params, scope),
    queryFn: async () => {
      const res = await ManagerInquiriesPipelineApi.fetchInquiries(params);
      if (!res.success) {
        throw new ManagerInfrastructureDomainError(res.message || 'Unable to load inquiries');
      }
      return { inquiries: (res.data?.inquiries ?? []) as Inquiry[], total: res.data?.total ?? 0 };
    },
    staleTime: INQUIRIES_STALE_TIME_MS,
    gcTime: INQUIRIES_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}

/**
 * @description Coordinates tenant- and user-scoped inquiry KPI statistics via ManagerInquiriesPipelineApi.
 * @dependencies Uses ManagerInquiriesPipelineApi, ManagerInquiriesPipelineQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real API failures surface without fallback data.
 */
export function useInquiryStatsQuery(params?: Record<string, string>) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerInquiriesPipelineQueryKeys.stats(params, scope),
    queryFn: async () => {
      const res = await ManagerInquiriesPipelineApi.fetchInquiryStats(params);
      if (!res.success || !res.data) {
        throw new ManagerInfrastructureDomainError(res.message || 'Unable to load inquiry statistics');
      }
      return res.data as InquiryStats;
    },
    staleTime: INQUIRIES_STALE_TIME_MS,
    gcTime: INQUIRIES_GC_TIME_MS,
  });
}

/**
 * @description Coordinates tenant- and user-scoped inquiry plan options via ManagerInquiriesPipelineApi.
 * @dependencies Uses ManagerInquiriesPipelineApi, ManagerInquiriesPipelineQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success.
 */
export function useInquiryPlansQuery() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerInquiriesPipelineQueryKeys.plans(scope),
    queryFn: async () => {
      const res = await ManagerInquiriesPipelineApi.fetchInquiryPlans();
      if (!res.success) {
        throw new ManagerInfrastructureDomainError(res.message || 'Unable to load plans');
      }
      return (res.data ?? []) as { name: string }[];
    },
    staleTime: INQUIRIES_STALE_TIME_MS,
    gcTime: INQUIRIES_GC_TIME_MS,
  });
}

/**
 * @description Coordinates tenant- and user-scoped membership plan pricing snapshots for lead conversion.
 * @dependencies Uses ManagerInquiriesPipelineApi, ManagerInquiriesPipelineQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success.
 */
export function useInquiryPlansSnapshotQuery() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerInquiriesPipelineQueryKeys.plansSnapshot(scope),
    queryFn: async () => {
      const res = await ManagerInquiriesPipelineApi.fetchInquiryPlansSnapshot();
      if (!res.success) {
        throw new ManagerInfrastructureDomainError(res.message || 'Unable to load plan pricing');
      }
      return (res.data ?? []) as unknown[];
    },
    staleTime: INQUIRIES_STALE_TIME_MS,
    gcTime: INQUIRIES_GC_TIME_MS,
  });
}
