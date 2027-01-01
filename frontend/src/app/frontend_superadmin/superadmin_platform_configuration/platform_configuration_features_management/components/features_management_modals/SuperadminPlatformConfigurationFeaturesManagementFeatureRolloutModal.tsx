// RESPONSIBILITY: Renders/orchestrates SuperadminPlatformConfigurationFeaturesFeatureRolloutModal within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the SuperadminPlatformConfigurationFeaturesFeatureRolloutModal and delegates canary tenant selection persistence to the feature mutation boundary.
import { useCallback, useEffect, useRef, useState } from 'react';

import { useVirtualizer } from '@tanstack/react-virtual';
import { Loader2, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import Tooltip from "@/components/ui/Tooltip";

import { useSuperadminPlatformConfigurationFeaturesManagementDialogA11y } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementDialogA11y';
import { useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutData } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutData';
import { useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation';
import { useSuperadminPlatformConfigurationFeaturesManagementUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementUnsavedChangesGuard';

import type { SuperadminPlatformConfigurationFeaturesFeatureRolloutModalProps } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_ui.types';


/**
 * @description Renders the SuperadminPlatformConfigurationFeaturesFeatureRolloutModal and delegates canary tenant selection persistence to the feature mutation boundary.
 * @dependencies Uses the existing feature-local API, query, state, and approved UI/infrastructure contracts imported by this component.
 * @edge-case Interactive, loading, empty, error, disabled, and repeated-action paths must remain recoverable through the owning feature contract.
 */
export default function SuperadminPlatformConfigurationFeaturesManagementFeatureRolloutModal({ isOpen, onClose, flag, onSaveRollout }: SuperadminPlatformConfigurationFeaturesFeatureRolloutModalProps) {
  'use no memo';
  const t = useTranslations('superadmin_platform_configuration_features');
  const { confirm } = useConfirm();
  const syncKey = `${isOpen}:${flag?.id ?? ''}:${(flag?.enabledTenantIds ?? []).join(',')}`;
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  const [search, setSearch] = useState('');
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>(() => (isOpen && flag ? flag.enabledTenantIds ?? [] : []));
  const idempotencyKeyRef = useRef<string | null>(null);
  const tenantScrollRef = useRef<HTMLDivElement>(null);
  const { tenants, isPending: isLoadingTenants, isError: hasTenantLoadError, refetch: refetchTenants } = useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutData(isOpen);
  const rolloutMutation = useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation(onSaveRollout, selectedTenantIds, idempotencyKeyRef, () => {
    idempotencyKeyRef.current = null;
    onClose();
  });

  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    const nextTenantIds = isOpen && flag ? flag.enabledTenantIds ?? [] : [];
    setSelectedTenantIds(nextTenantIds);
    setSearch('');
  }

  // EFFECT INTENT: Reset stale idempotency key when reopening or switching target flags without cascading state updates.
  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [isOpen, flag?.id]);

  const baselineTenantIds = isOpen && flag ? flag.enabledTenantIds ?? [] : [];
  const isDirty = isOpen && Boolean(flag) && JSON.stringify([...selectedTenantIds].sort()) !== JSON.stringify([...baselineTenantIds].sort());
  const requestClose = useCallback(async () => {
    if (isDirty && !rolloutMutation.isPending) {
      const approved = await confirm({ title: t('ui.unsaved_changes_title'), message: t('ui.unsaved_rollout_changes_discard'), type: 'warning', confirmText: t('ui.discard_changes'), cancelText: t('ui.cancel_action') });
      if (!approved) return;
    }
    onClose();
  }, [confirm, isDirty, onClose, rolloutMutation.isPending, t]);
  useSuperadminPlatformConfigurationFeaturesManagementUnsavedChangesGuard(isDirty && !rolloutMutation.isPending, t('ui.unsaved_rollout_changes_discard'));
  const dialogRef = useSuperadminPlatformConfigurationFeaturesManagementDialogA11y(isOpen && Boolean(flag), requestClose);

  const filteredGyms = (tenants ?? []).filter((gym) => {
    const query = search.trim().toLowerCase();
    return !query || gym.name.toLowerCase().includes(query) || gym.id.toLowerCase().includes(query);
  });
  const shouldVirtualizeTenants = filteredGyms.length > 50;
  // eslint-disable-next-line react-hooks/incompatible-library -- @tanstack/react-virtual returns imperative getters; opted out via 'use no memo'.
  const tenantVirtualizer = useVirtualizer({
    count: shouldVirtualizeTenants ? filteredGyms.length : 0,
    getScrollElement: () => tenantScrollRef.current,
    estimateSize: () => 48,
    overscan: 8,
  });
  const virtualTenantRows = tenantVirtualizer.getVirtualItems();

  const renderTenantOption = (gym: (typeof filteredGyms)[number], index: number, virtualRow?: (typeof virtualTenantRows)[number]) => {
    const selected = selectedTenantIds.includes(gym.id);
    return (
      <div
        key={gym.id}
        role="listitem"
        aria-posinset={index + 1}
        aria-setsize={filteredGyms.length}
        className={virtualRow ? 'absolute left-0 top-0 w-full' : undefined}
        style={virtualRow ? { transform: `translateY(${virtualRow.start}px)`, height: `${virtualRow.size}px` } : undefined}
      >
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => setSelectedTenantIds((previous) => previous.includes(gym.id) ? previous.filter((id) => id !== gym.id) : [...previous, gym.id])}
          className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-md border px-4 py-3 text-start text-sm motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${selected ? 'border-border-focus bg-primary-subtle text-primary-text' : 'border-transparent text-text-primary hover:bg-surface-hover'} motion-safe:active:scale-95 ${virtualRow ? 'h-12' : ''}`}
          data-testid={`superadmin_platform_configuration_features-features-feature-rollout-modal-rollout-${index}`}
        >
          <Tooltip content={gym.name}><span className="truncate font-medium">{gym.name}</span></Tooltip>
          <span className="shrink-0 text-xs text-text-secondary">{gym.id}</span>
        </button>
      </div>
    );
  };

  const renderTenantContent = () => {
    if (isLoadingTenants) {
      return (
        <div className="flex flex-1 items-center justify-center" aria-busy="true" data-testid="superadmin_platform_configuration_features-feature-rollout-loading-state">
          <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin text-text-primary" aria-hidden="true" />
          <span className="sr-only">{t('ui.loading_superadmin_gyms_1d04321')}</span>
        </div>
      );
    }
    if (hasTenantLoadError) {
      return (
        <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center text-sm text-danger-text">
          <span>{t('ui.gyms_could_not_be_loaded')}</span>
          <button type="button" onClick={() => void refetchTenants()} className="min-h-11 rounded-md border border-border px-3 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{t('ui.retry_3a73ca1')}</button>
        </div>
      );
    }
    if (filteredGyms.length === 0) {
      return (
        <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-text-secondary">{t('ui.no_superadmin_gyms_match_this_search_3bbc26b')}</div>
      );
    }
    if (shouldVirtualizeTenants) {
      return (
        <div ref={tenantScrollRef} className="flex-1 overflow-y-auto p-2" data-testid="superadmin-platform-configuration-feature-rollout-virtual-scroll">
          {/* Dynamic inline geometry is limited to the approved virtualizer's measured row offsets and total scroll extent. */}
          <div role="list" aria-label={t('ui.select_superadmin_gyms_to_enable_c2505fc')} style={{ height: `${tenantVirtualizer.getTotalSize()}px`, position: 'relative' }}>
            {virtualTenantRows.map((virtualRow) => {
              const gym = filteredGyms[virtualRow.index];
              return gym ? renderTenantOption(gym, virtualRow.index, virtualRow) : null;
            })}
          </div>
        </div>
      );
    }
    return (
      <div ref={tenantScrollRef} role="list" aria-label={t('ui.select_superadmin_gyms_to_enable_c2505fc')} className="flex-1 space-y-1 overflow-y-auto p-2">
        {filteredGyms.map((gym, index) => renderTenantOption(gym, index))}
      </div>
    );
  };

  if (!isOpen || !flag) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-overlay-backdrop p-4 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in" role="dialog" aria-modal="true" aria-labelledby="superadmin-feature-rollout-title" data-testid="superadmin_platform_configuration_features-superadmin-features-feature-rollout-modal-feature-rollout-modal-dialog" ref={dialogRef}>
      <div className="my-auto flex max-h-dialog-desktop w-full max-w-md flex-col overflow-hidden rounded-xl border border-border bg-overlay shadow-dialog motion-safe:animate-in motion-safe:zoom-in-95">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-5">
          <div>
            <h2 id="superadmin-feature-rollout-title" className="text-xl font-bold text-text-primary">{t('ui.canary_rollout_6a7afe3')}</h2>
            <p className="text-sm text-text-secondary">{t('ui.select_superadmin_gyms_to_enable_c2505fc')} <span className="font-semibold text-text-primary">{flag.name}</span></p>
          </div>
          <button type="button" data-autofocus="true" onClick={() => void requestClose()} disabled={rolloutMutation.isPending} aria-label={t('ui.close_canary_rollout_dialog_2f96903')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:active:scale-95" data-testid="superadmin_platform_configuration_features-superadmin-features-feature-rollout-modal-feature-rollout-modal-close">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
          <div className="relative shrink-0">
            <label htmlFor="superadmin-feature-rollout-search" className="sr-only">{t('ui.search_by_gym_name_or_id_1d26f03')}</label>
            <Search size={18} strokeWidth={2} aria-hidden="true" className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input id="superadmin-feature-rollout-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('ui.search_by_gym_name_or_id_1d26f03')} className="min-h-11 w-full rounded-lg border border-border-input bg-input ps-10 pe-4 text-sm text-text-primary focus:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out" data-testid="superadmin_platform_configuration_features-superadmin-features-feature-rollout-modal-feature-rollout-modal-search" />
          </div>

          <div className="flex shrink-0 items-center justify-between px-1">
            <span className="text-sm font-semibold text-text-secondary">{t('ui.found_d2cf1f1')} {filteredGyms.length} {t('ui.superadmin_gyms_38e723d')}</span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setSelectedTenantIds(filteredGyms.map((gym) => gym.id))} className="min-h-11 px-1 text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95" data-testid="superadmin_platform_configuration_features-superadmin-features-feature-rollout-modal-rollout-modal-select-all">{t('ui.select_all_7a01238')}</button>
              <button type="button" onClick={() => setSelectedTenantIds([])} className="min-h-11 px-1 text-xs font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95" data-testid="superadmin_platform_configuration_features-superadmin-features-feature-rollout-modal-feature-rollout-modal-clear">{t('ui.clear_4d4e3f3')}</button>
            </div>
          </div>

          <div className="flex h-64 shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-card">
            {renderTenantContent()}
          </div>
        </div>

        {rolloutMutation.isError ? (
          <div role="alert" aria-live="assertive" className="mx-6 mt-4 shrink-0 rounded-lg border border-border bg-danger-bg px-4 py-3 text-sm text-danger-text" data-testid="superadmin_platform_configuration_features-feature-rollout-save-error">
            {t('ui.action_failed_retry')}
          </div>
        ) : null}

        <div className="flex shrink-0 justify-end gap-3 border-t border-border bg-sidebar px-6 py-5">
          <button type="button" onClick={() => void requestClose()} disabled={rolloutMutation.isPending} className="min-h-11 rounded-md border border-border px-5 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:active:scale-95" data-testid="superadmin_platform_configuration_features-superadmin-features-feature-rollout-modal-feature-rollout-modal-cancel">{t('ui.cancel_9818bac')}</button>
          <button type="button" onClick={() => { void rolloutMutation.mutateAsync().catch(() => undefined); }} disabled={rolloutMutation.isPending} className="inline-flex min-h-11 min-w-44 items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50" data-testid="superadmin_platform_configuration_features-superadmin-features-feature-rollout-modal-feature-rollout-modal-save">
            {rolloutMutation.isPending ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />{t('ui.saving_dc97212')}</> : t('ui.save_rollout_gyms', { count: selectedTenantIds.length })}
          </button>
        </div>
      </div>
    </div>
  );
}
