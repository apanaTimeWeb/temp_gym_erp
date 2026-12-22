// DATA FLOW: Verified session identity → tenant-scoped ManagerBusinessSettingsQuery → ManagerBusinessSettingsApi → TanStack Query v5.
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerBusinessSettingsApi } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.api';
import {
  ManagerBusinessSettingsQueryKeys,
  type BusinessSettingsQueryTenantScope,
} from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.query_keys';
import { ManagerBusinessSettingsDomainError } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.domain_error';

const SETTINGS_STALE_TIME_MS = 120_000;
const SETTINGS_GC_TIME_MS = 600_000;

/** Derives tenant/user scope from verified server session hook (never synchronous null getUser()). */
export function useBusinessSettingsTenantScope(): BusinessSettingsQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

/**
 * @description Reads tenant-scoped Manager settings through the module API and TanStack Query v5.
 */
export function useManagerBusinessSettingsQuery(providedScope?: BusinessSettingsQueryTenantScope) {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');
  const resolvedScope = useBusinessSettingsTenantScope();
  const scope = providedScope ?? resolvedScope;

  const query = useQuery({
    queryKey: ManagerBusinessSettingsQueryKeys.current(scope),
    queryFn: async () => {
      const response = await ManagerBusinessSettingsApi.fetchSettings();
      if (!response.success) {
        throw new ManagerBusinessSettingsDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response;
    },
    staleTime: SETTINGS_STALE_TIME_MS,
    gcTime: SETTINGS_GC_TIME_MS,
  });

  return Object.assign(query, { scope });
}
