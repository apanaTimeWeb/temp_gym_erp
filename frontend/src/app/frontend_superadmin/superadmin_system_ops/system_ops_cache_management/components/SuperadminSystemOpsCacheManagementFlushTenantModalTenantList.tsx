// RESPONSIBILITY: Renders Superadmin System Ops Cache Management Flush Tenant Modal Tenant List using its declared props and feature-local hooks.
'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import Tooltip from '@/components/ui/Tooltip';

import type { SuperadminSystemOpsCacheManagementFlushTenantModalTenantListProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_flush_tenant_modal_tenant_list.types';

/** @description Scrollable tenant checklist inside the tenant cache flush modal with loading/error/empty states. */
export default function SuperadminSystemOpsCacheManagementFlushTenantModalTenantList({
  isPending,
  isError,
  tenants,
  filteredTenants,
  selectedTenantIds,
  onRetry,
  onToggle,
}: SuperadminSystemOpsCacheManagementFlushTenantModalTenantListProps) {
  const t = useTranslations('superadmin_system_ops_cache_management');

  const renderContent = () => {
    if (isPending) {
      return (
        <div
          className="flex flex-1 items-center justify-center"
          aria-busy="true"
          role="status"
          data-testid="superadmin_system_ops_cache_management-flush-tenant-loading-state"
        >
          <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin text-primary-text" aria-hidden="true" />
        </div>
      );
    }

    if (isError) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center" role="alert">
          <p className="text-sm text-danger-text">{t('ui.tenants_could_not_be_loaded_a5c0597')}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 rounded-md border border-border px-4 py-2 text-sm text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-flush-tenant-modal-retry"
          >
            {t('ui.retry_9dfd4ea')}
          </button>
        </div>
      );
    }

    if (filteredTenants.length === 0) {
      return (
        <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-text-secondary" role="status">
          {tenants.length === 0 ? t('ui.no_tenants_available') : t('ui.no_tenants_match_this_search_d6cc7e6')}
        </div>
      );
    }

    return (
      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {filteredTenants.map((tenant, index) => {
          const selected = selectedTenantIds.includes(tenant.id);
          return (
            <button
              key={tenant.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(tenant.id)}
              className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-md border px-4 py-3 text-start text-sm motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer ${
                selected
                  ? 'border-border-focus bg-primary-subtle text-primary-text'
                  : 'border-transparent text-text-primary hover:bg-surface-hover'
              }`}
              data-testid={`superadmin_system_ops_cache_management-flush-tenant-modal-action5-${index}`}
            >
              <Tooltip content={tenant.name}>
                <span className="truncate font-medium">{tenant.name}</span>
              </Tooltip>
              <span className="shrink-0 text-xs text-text-secondary">{tenant.id}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return <div className="flex h-64 flex-col overflow-hidden rounded-lg border border-border bg-card">{renderContent()}</div>;
}
