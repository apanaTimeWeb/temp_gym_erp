'use client';
// DATA FLOW: MSW/Backend → fetchGymDetailBusinessOverview(gymId) → TanStack Query → Gym 360 Overview UI
// RESPONSIBILITY: Owns session-scoped query orchestration for the route-specific Gym 360 Overview. No JSX.

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { fetchGymDetailBusinessOverview } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail_business_overview.api';
import { SUPERADMIN_GYMS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail.query_keys';
import { createSuperadminGymsDetailFormApiError } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/utils/SuperadminGymsDetailFeedback';
import { usePermissions } from '@/lib/usePermissions';

/**
 * @description Manages session-scoped detail query orchestration for a single gym route.
 * @dependencies Uses fetchGymDetailBusinessOverview, scopedDetailBusinessOverview key, and usePermissions().
 * @edge-case Sanitizes API failures and disables query when gymId is empty.
 */
export function useSuperadminGymsDetail(gymId: string) {
  const { user } = usePermissions();
  const t = useTranslations('superadmin_gyms');
  return useQuery({
    queryKey: SUPERADMIN_GYMS_QUERY_KEYS.scopedDetailBusinessOverview(
      { tenantId: user?.tenantId, userId: user?.id },
      gymId,
    ),
    queryFn: async () => {
      const response = await fetchGymDetailBusinessOverview(gymId);
      if (!response.success) {
        throw createSuperadminGymsDetailFormApiError(response, t('ui.failed_to_load_gym_details_2969c6c4'));
      }
      return response;
    },
    enabled: gymId.length > 0,
  });
}
