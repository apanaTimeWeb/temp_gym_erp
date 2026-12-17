// RESPONSIBILITY: Renders/orchestrates SuperadminSystemOpsCacheManagementRedisControls within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Loader2, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminSystemOpsCacheManagementRedisControlsProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_redis_controls.types';

/**
 * @description Presents the critical Redis cache controls without owning confirmation, API calls, or tenant state.
 * @dependencies Receives mutation intents from the feature orchestrator and uses module-local translations.
 * @edge-case Global flush remains disabled while pending; destructive confirmation happens before the mutation boundary.
 */
export default function SuperadminSystemOpsCacheManagementRedisControls({
  isFlushingGlobal,
  onFlushAll,
  onOpenTenantFlush,
}: SuperadminSystemOpsCacheManagementRedisControlsProps) {
  const t = useTranslations('superadmin_system_ops_cache_management');
  return (
    <section
      className="rounded-2xl border border-border bg-card p-6 shadow-card"
      aria-labelledby="superadmin-infrastructure-redis-controls-title"
    >
      <div className="mb-4 flex items-center gap-2">
        <Zap size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
        <h2 id="superadmin-infrastructure-redis-controls-title" className="text-xl font-bold text-text-primary">
          {t('ui.redis_cache_global_control_29dcd6d')}
        </h2>
      </div>
      <p className="mb-6 text-sm text-text-secondary">
        {t('ui.the_saas_platform_uses_redis_to_cache_massive_multi__8193c5c')}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-redis-controls-redis-controls-flush-all"
          onClick={() => void onFlushAll()}
          disabled={isFlushingGlobal}
          className="min-h-11 flex w-full sm:w-auto sm:min-w-44 items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-5 py-2.5 font-semibold text-on-primary shadow-card disabled:opacity-50 motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          {isFlushingGlobal ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : null}
          <span>{t('ui.flush_all_tenants_2aa0c05')}</span>
        </button>
        <button
          type="button"
          onClick={onOpenTenantFlush}
          className="min-h-11 flex w-full sm:w-auto sm:min-w-44 items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-5 py-2.5 font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          data-testid="superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-redis-controls-redis-controls-flush-tenant"
        >
          {t('ui.flush_specific_tenant_7d43c74')}
        </button>
      </div>
    </section>
  );
}
