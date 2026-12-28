'use client';

import { useMemo, useRef, useState } from 'react';

import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import { useUrlState } from '@/hooks/useUrlState';

import {
  SUPERADMIN_INFRASTRUCTURE_FILTER_ALL,
  SUPERADMIN_INFRASTRUCTURE_STATUS_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/constants/superadmin_system_ops_cache_management.constants';
import { useSuperadminSystemOpsCacheManagementActions } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/hooks/useSuperadminSystemOpsCacheManagementActions';
import { useSuperadminSystemOpsCacheManagementData } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/hooks/useSuperadminSystemOpsCacheManagementData';

/** Accept only status values exposed by the filter controls; malformed URL state falls back to ALL. */
export function normalizeInfrastructureStatusFilter(value: string | null | undefined): string {
  return SUPERADMIN_INFRASTRUCTURE_STATUS_OPTIONS.some((option) => option.value === value)
    ? (value as string)
    : SUPERADMIN_INFRASTRUCTURE_FILTER_ALL;
}

// DATA FLOW: Feature/API/query inputs -> useSuperadminSystemOpsCacheManagementMainViewModel -> owning feature view/components.
/**
 * @description Owns URL filters, server queries, mutation confirmations, and translated view-model data for Cache Management.
 * @dependencies Feature-owned data/actions hooks plus approved URL state and confirmation infrastructure.
 * @edge-case Reuses one idempotency key for repeated retries of the same confirmed cache-flush intent and clears it after success.
 */
export function useSuperadminSystemOpsCacheManagementMainViewModel() {
  const t = useTranslations('superadmin_system_ops_cache_management');
  const { getParam, setParam } = useUrlState();
  const { confirm } = useConfirm();
  const [isFlushModalOpen, setIsFlushModalOpen] = useState(false);
  const globalFlushIdempotencyKeyRef = useRef<string | null>(null);
  const statusFilter = normalizeInfrastructureStatusFilter(getParam('statusFilter', SUPERADMIN_INFRASTRUCTURE_FILTER_ALL));
  const setStatusFilter = (value: string) => setParam('statusFilter', normalizeInfrastructureStatusFilter(value));
  const queryParams = useMemo(
    () => (statusFilter && statusFilter !== SUPERADMIN_INFRASTRUCTURE_FILTER_ALL ? { statusFilter } : {}) as Record<string, string>,
    [statusFilter],
  );
  const { redisQuery } = useSuperadminSystemOpsCacheManagementData(queryParams);
  const { flushGlobalCache, isFlushingGlobal, flushTenantCache } = useSuperadminSystemOpsCacheManagementActions();
  const { data: redisRes, isPending: isPendingRedis, isError: isErrorRedis, refetch: refetchRedis, isFetching: isFetchingRedis } = redisQuery;
  const redisTelemetry = redisRes?.data;
  const statusOptions = SUPERADMIN_INFRASTRUCTURE_STATUS_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }));

  const handleFlushAll = async (): Promise<void> => {
    if (isFlushingGlobal) return;
    const confirmed = await confirm({
      title: t('ui.confirm_flush_global_title'),
      message: t('ui.confirm_flush_global_message'),
      confirmText: t('ui.flush_all_action'),
      type: 'warning',
    }).catch(() => false);
    if (!confirmed) return;
    try {
      globalFlushIdempotencyKeyRef.current ??= crypto.randomUUID();
      const response = await flushGlobalCache(globalFlushIdempotencyKeyRef.current);
      toast.success(response.message || t('state.success'), { id: 'superadmin-infrastructure-flush-global' });
      globalFlushIdempotencyKeyRef.current = null;
    } catch {
      toast.error(t('ui.action_failed_retry'), { id: 'superadmin-infrastructure-flush-global-error' });
    }
  };

  const handleFlushSpecific = async (tenantIds: string[], idempotencyKey: string): Promise<void> => {
    try {
      const response = await flushTenantCache({ tenantIds, idempotencyKey });
      toast.success(response.message || t('state.success'), { id: 'superadmin-infrastructure-flush-tenant' });
    } catch (error: unknown) {
      toast.error(t('ui.action_failed_retry'), { id: 'superadmin-infrastructure-flush-tenant-error' });
      throw error;
    }
  };

  return {
    t,
    statusFilter,
    statusOptions,
    setStatusFilter,
    redisTelemetry,
    isPendingRedis,
    isErrorRedis,
    refetchRedis,
    isFetchingRedis,
    isFlushingGlobal,
    handleFlushAll,
    handleFlushSpecific,
    isFlushModalOpen,
    openFlushModal: () => setIsFlushModalOpen(true),
    closeFlushModal: () => setIsFlushModalOpen(false),
  };
}
