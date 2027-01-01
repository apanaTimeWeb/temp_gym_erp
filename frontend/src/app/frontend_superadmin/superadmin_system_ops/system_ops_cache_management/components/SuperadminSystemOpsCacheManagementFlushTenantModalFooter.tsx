// RESPONSIBILITY: Renders Superadmin System Ops Cache Management Flush Tenant Modal Footer using its declared props and feature-local hooks.
'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminSystemOpsCacheManagementFlushTenantModalFooterProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_flush_tenant_modal_footer.types';

/** @description Action footer bar for the tenant cache flush confirmation modal. */
export default function SuperadminSystemOpsCacheManagementFlushTenantModalFooter({
  isPending,
  isTenantQueryPending,
  selectedCount,
  onClose,
  onFlush,
}: SuperadminSystemOpsCacheManagementFlushTenantModalFooterProps) {
  const t = useTranslations('superadmin_system_ops_cache_management');
  return (
    <div className="flex justify-end gap-3 border-t border-border bg-sidebar px-6 py-5">
      <button
        type="button"
        onClick={onClose}
        disabled={isPending}
        className="min-h-11 rounded-md border border-border px-5 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:active:scale-95 cursor-pointer"
        data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-flush-tenant-modal-cancel"
      >
        {t('ui.cancel_5ab7db1')}
      </button>
      <button
        type="button"
        onClick={onFlush}
        disabled={selectedCount === 0 || isPending || isTenantQueryPending}
        className="inline-flex min-h-11 min-w-44 items-center justify-center gap-2 rounded-md border border-warning bg-warning-bg px-5 py-2.5 text-sm font-medium text-warning-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:active:scale-95 cursor-pointer"
        data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-flush-tenant-modal-control"
      >
        {isPending ? (
          <>
            <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            <span>{t('ui.flushing_4c9e01f')}</span>
          </>
        ) : (
          t('ui.flush_tenants')
        )}
      </button>
    </div>
  );
}
