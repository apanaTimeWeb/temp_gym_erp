// RESPONSIBILITY: Renders Superadmin System Ops Cache Management Flush Tenant Modal Selection Controls using its declared props and feature-local hooks.
'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminSystemOpsCacheManagementFlushTenantModalSelectionControlsProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_flush_tenant_modal_selection_controls.types';

/** @description Search bar and select-all/clear controls inside the tenant cache flush modal. */
export default function SuperadminSystemOpsCacheManagementFlushTenantModalSelectionControls({
  search,
  filteredCount,
  onSearchChange,
  onSelectAll,
  onClear,
}: SuperadminSystemOpsCacheManagementFlushTenantModalSelectionControlsProps) {
  const t = useTranslations('superadmin_system_ops_cache_management');
  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="relative">
        <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
        <label htmlFor="superadmin-flush-tenant-search" className="sr-only">
          {t('ui.search_tenants_512d7ce')}
        </label>
        <input
          id="superadmin-flush-tenant-search"
          type="search"
          placeholder={t('ui.search_by_tenant_name_or_id_f410e3a')}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="min-h-11 w-full rounded-lg border border-border-input bg-input py-2.5 ps-10 pe-4 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus motion-safe:transition-all motion-safe:duration-base"
          data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-flush-tenant-modal-search"
        />
      </div>
      <div className="flex items-center justify-between px-1">
        <span className="text-sm font-semibold text-text-secondary">
          {t('ui.found_aad1d5d')} {filteredCount} {t('ui.tenants_1264d7d')}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onSelectAll}
            className="min-h-11 px-2 text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-tenant-modal-select-all"
          >
            {t('ui.select_all_66d7b9b')}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 px-2 text-xs font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-flush-tenant-modal-clear"
          >
            {t('ui.clear_3b4184d')}
          </button>
        </div>
      </div>
    </div>
  );
}
