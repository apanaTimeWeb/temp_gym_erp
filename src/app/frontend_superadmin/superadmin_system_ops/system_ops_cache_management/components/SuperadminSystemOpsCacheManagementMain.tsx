// RESPONSIBILITY: Composes the independently refreshable cache telemetry and confirmed flush workflow.
'use client';

import FlushModal from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementFlushTenantModal';
import RedisControls from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementRedisControls';
import RedisTelemetry from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementRedisTelemetrySection';
import { useSuperadminSystemOpsCacheManagementMainViewModel } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/hooks/useSuperadminSystemOpsCacheManagementMainViewModel';

/** @description Main container for Superadmin Redis cache telemetry and confirmed cache flush workflows. */
export default function SuperadminSystemOpsCacheManagementMain() {
  const vm = useSuperadminSystemOpsCacheManagementMainViewModel();
  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <h1 className="text-page-title font-bold text-text-primary">{vm.t('ui.redis_cache_telemetry')}</h1>
      </header>
      <RedisTelemetry
        isPending={vm.isPendingRedis}
        isError={vm.isErrorRedis}
        telemetry={vm.redisTelemetry}
        onRetry={() => void vm.refetchRedis()}
      />
      <RedisControls
        isFlushingGlobal={vm.isFlushingGlobal}
        onFlushAll={vm.handleFlushAll}
        onOpenTenantFlush={vm.openFlushModal}
      />
      <FlushModal
        isOpen={vm.isFlushModalOpen}
        onClose={vm.closeFlushModal}
        onFlush={vm.handleFlushSpecific}
      />
    </section>
  );
}
