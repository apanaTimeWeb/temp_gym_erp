// DATA FLOW: Selected segment → tenant-scoped recipient query → Compose-owned recipient UI.
'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.query_keys';
import type { CommSegment } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

const SEGMENT_STALE_TIME_MS = 60_000;
const SEGMENT_GC_TIME_MS = 5 * 60_000;

/**
 * @description Loads recipients for the selected saved segment and surfaces domain failures cleanly to the compose UI.
 * @dependencies Uses ManagerCommunicationsCampaignsApi, tenant-scoped query keys, and getUser().
 * @edge-case Disabled for the `custom` segment; throws ManagerInfrastructureDomainError on !response.success.
 */
export function useManagerCommunicationsCampaignsQueries(selectedSegment: CommSegment) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  const query = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.segment(selectedSegment, scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchSegmentRecipients(selectedSegment);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    enabled: selectedSegment !== 'custom',
    staleTime: SEGMENT_STALE_TIME_MS,
    gcTime: SEGMENT_GC_TIME_MS,
    placeholderData: keepPreviousData,
  });

  return {
    segmentRecipients: query.data?.data ?? [],
    loadingRecipients: query.isFetching,
    recipientsError: query.isError,
    recipientsErrorValue: query.error,
    retryRecipients: query.refetch,
  };
}
