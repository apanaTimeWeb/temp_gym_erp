// DATA FLOW: Verified session identity + selected segment → tenant-scoped TanStack Query v5 → Compose recipient UI.
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import {
  ManagerCommunicationsCampaignsQueryKeys,
  type ComposeQueryTenantScope,
} from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.query_keys';
import { ManagerCommunicationsComposeDomainError } from '@/app/frontend_manager/manager_communications/communications_compose/utils/manager_communications_compose.domain_error';
import type { CommSegment } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

const SEGMENT_STALE_TIME_MS = 60_000;
const SEGMENT_GC_TIME_MS = 5 * 60_000;

/** Derives tenant/user scope from the verified server session hook (never synchronous null getUser()). */
export function useComposeTenantScope(): ComposeQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

/**
 * @description Loads recipients for the selected saved segment with scope-guarded placeholderData and domain error classification.
 * @dependencies Uses ManagerCommunicationsCampaignsApi, tenant-scoped query keys, and usePermissions().
 * @edge-case Disabled for the `custom` segment; never leaks previous tenant rows across session switches.
 */
export function useManagerCommunicationsCampaignsQueries(
  selectedSegment: CommSegment,
  providedScope?: ComposeQueryTenantScope,
) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const resolvedScope = useComposeTenantScope();
  const scope = providedScope ?? resolvedScope;

  const query = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.segment(selectedSegment, scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchSegmentRecipients(selectedSegment);
      if (!response.success) {
        throw new ManagerCommunicationsComposeDomainError(response.message || t('COPY_COMPOSE_RECIPIENTS_ERROR'));
      }
      return response;
    },
    enabled: selectedSegment !== 'custom',
    staleTime: SEGMENT_STALE_TIME_MS,
    gcTime: SEGMENT_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      const sameScope =
        Array.isArray(prevKey) &&
        prevKey[2] === (scope.tenantId ?? 'anon-tenant') &&
        prevKey[3] === (scope.branchId ?? 'all') &&
        prevKey[4] === (scope.userId ?? 'anon');
      return sameScope ? previousData : undefined;
    },
  });

  return {
    scope,
    segmentRecipients: query.data?.data ?? [],
    loadingRecipients: selectedSegment !== 'custom' && query.isFetching,
    recipientsError: query.isError,
    recipientsErrorValue: query.error,
    retryRecipients: query.refetch,
  };
}
