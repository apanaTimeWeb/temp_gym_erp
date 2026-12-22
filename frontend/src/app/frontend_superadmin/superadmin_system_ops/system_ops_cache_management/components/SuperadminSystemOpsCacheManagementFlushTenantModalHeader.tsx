// RESPONSIBILITY: Renders Superadmin System Ops Cache Management Flush Tenant Modal Header using its declared props and feature-local hooks.
'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminSystemOpsCacheManagementFlushTenantModalHeaderProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_flush_tenant_modal_header.types';

/** @description Header bar for the tenant-scoped Redis cache flush dialog. */
export default function SuperadminSystemOpsCacheManagementFlushTenantModalHeader({
  isPending,
  onClose,
}: SuperadminSystemOpsCacheManagementFlushTenantModalHeaderProps) {
  const t = useTranslations('superadmin_system_ops_cache_management');
  return (
    <div className="flex items-center justify-between border-b border-border px-6 py-5 bg-card">
      <div>
        <h2 id="superadmin-flush-tenant-title" className="text-lg font-bold text-text-primary">
          {t('ui.flush_specific_tenant_7d43c74')}
        </h2>
        <p className="text-sm text-text-secondary">
          {t('ui.select_tenants_whose_redis_cache_should_be_cleared_04932a1')}
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        disabled={isPending}
        aria-label={t('ui.close_tenant_cache_flush_dialog_e2d344d')}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:active:scale-95 cursor-pointer"
      >
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
