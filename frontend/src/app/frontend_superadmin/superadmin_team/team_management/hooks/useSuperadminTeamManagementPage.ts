'use client';
// DATA FLOW: API → useSuperadminTeamManagementPage → SuperadminTeamManagementMain
// RESPONSIBILITY: Owns TanStack Query server state for the Platform Team page with session-scoped cache isolation.

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { fetchTeam } from '@/app/frontend_superadmin/superadmin_team/team_management/api/superadmin_team_management.api';
import { SUPERADMIN_TEAM_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_team/team_management/api/superadmin_team_management.query_keys';
import { usePermissions } from '@/lib/usePermissions';

/**
 * @description Loads Platform Team directory, roles, and alert preferences scoped by the authenticated session.
 * @dependencies Uses fetchTeam, SUPERADMIN_TEAM_QUERY_KEYS.scopedOverview, and usePermissions().
 * @edge-case Treats API failure envelopes as query errors without exposing raw 5xx/internal error strings.
 */
export function useSuperadminTeamManagementPage() {
  const t = useTranslations('superadmin_team');
  const { user } = usePermissions();
  const queryKey = SUPERADMIN_TEAM_QUERY_KEYS.scopedOverview({
    tenantId: user?.tenantId,
    userId: user?.id,
  });

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await fetchTeam();
      if (!response.success) {
        throw new Error(t('ui.platform_team_data_could_not_be_loaded_3e52e50b'));
      }
      return response;
    },
  });

  return {
    data: query.data?.data ?? null,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
