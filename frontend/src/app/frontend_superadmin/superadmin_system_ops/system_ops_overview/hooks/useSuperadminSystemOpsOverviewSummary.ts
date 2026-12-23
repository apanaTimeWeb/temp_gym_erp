'use client';
// DATA FLOW: API -> useSuperadminSystemOpsOverviewSummary -> SuperadminSystemOpsOverview.
// RESPONSIBILITY: Owns actor/tenant-scoped TanStack Query server state for the System Ops summary feature.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { fetchSuperadminSystemOpsSummary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/api/superadmin_system_ops_overview.api';
import { SUPERADMIN_SYSTEM_OPS_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/api/superadmin_system_ops_overview.query_keys';
import { sanitizeSuperadminSystemOpsOverviewMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/utils/SuperadminSystemOpsOverviewFeedback';

/**
 * @description Loads the System Ops dashboard summary from the feature API contract under a scoped query key.
 * @dependencies Consumes feature-local API/query/feedback contracts and approved global session hook only.
 * @edge-case Masks 5xx/SQL/ORM error strings and isolates cached data per actor/tenant scope.
 */
export function useSuperadminSystemOpsOverviewSummary() {
  const t = useTranslations('superadmin_system_ops');
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.tenantId, user?.id, user?.role],
  );

  return useQuery({
    queryKey: SUPERADMIN_SYSTEM_OPS_OVERVIEW_QUERY_KEYS.scopedSummary(scope),
    queryFn: async () => {
      const response = await fetchSuperadminSystemOpsSummary();
      if (!response.success) {
        throw new Error(
          sanitizeSuperadminSystemOpsOverviewMessage(
            response.message,
            response.statusCode,
            t('ui.system_operations_data_could_not_be_loaded_e9f8223'),
          ),
        );
      }
      return response;
    },
  });
}
