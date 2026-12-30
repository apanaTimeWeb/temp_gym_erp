// RESPONSIBILITY: Renders/orchestrates SuperadminSystemOpsInfrastructureResourceMetrics within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Cpu, HardDrive, Server } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ProgressBar from '@/components/ui/ProgressBar';
import { displayValue } from '@/lib/display_value';

import type { SuperadminSystemOpsInfrastructureResourceMetricsProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/types/superadmin_system_ops_infrastructure_resource_metrics.types';

/**
 * @description Displays resource utilization KPIs using semantic theme tokens and the shared progress primitive.
 * @dependencies Receives only derived numeric values from the infrastructure view model.
 * @edge-case Missing node coverage is represented by the owning view-model counts and displayValue fallback.
 */
export default function SuperadminSystemOpsInfrastructureResourceMetrics({
  withCpuCount,
  withMemCount,
  withDiskCount,
  avgCpu,
  avgMem,
  avgDisk,
}: SuperadminSystemOpsInfrastructureResourceMetricsProps) {
  const t = useTranslations('superadmin_system_ops_infrastructure');
  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-3" aria-label={t('ui.server_infrastructure_e8ce2ff')}>
      <article className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-info-bg border border-info p-2 text-info-text" aria-hidden="true">
            <Cpu size={18} strokeWidth={2} />
          </div>
          <h2 className="text-lg font-bold text-text-primary">{t('ui.cpu_usage_5dff621')}</h2>
        </div>
        <div className="mb-2 flex items-end gap-2 tabular-nums">
          <span className="text-4xl font-extrabold text-text-primary">{displayValue(avgCpu)}</span>
          {avgCpu !== null ? <span className="text-xl font-medium text-text-secondary">{t('ui.text_0bcef9c4')}</span> : null}
        </div>
        {avgCpu !== null ? (
          <div className="h-2 w-full overflow-hidden rounded-full bg-floating">
            <ProgressBar
              value={avgCpu}
              label={t('ui.cpu_usage_5dff621')}
              data-testid="superadmin-system-ops-superadmin-system-ops-infrastructure-resource-metrics-progress-bar-1"
            />
          </div>
        ) : (
          <p className="text-xs text-text-secondary">{t('ui.telemetry_unavailable')}</p>
        )}
        <p className="mt-3 text-xs text-text-secondary">
          {t('ui.avg_load_across_3073662')} {withCpuCount} {t('ui.compute_nodes_ef7efb4')}
        </p>
      </article>

      <article className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-warning-bg border border-warning p-2 text-warning-text" aria-hidden="true">
            <Server size={18} strokeWidth={2} />
          </div>
          <h2 className="text-lg font-bold text-text-primary">{t('ui.memory_ram_67d2d61')}</h2>
        </div>
        <div className="mb-2 flex items-end gap-2 tabular-nums">
          <span className={`text-4xl font-extrabold ${avgMem !== null && avgMem > 80 ? 'text-warning-text' : 'text-text-primary'}`}>
            {displayValue(avgMem)}
          </span>
          {avgMem !== null ? <span className="text-xl font-medium text-text-secondary">{t('ui.text_0bcef9c4')}</span> : null}
        </div>
        {avgMem !== null ? (
          <div className="h-2 w-full overflow-hidden rounded-full bg-floating">
            <ProgressBar
              value={avgMem}
              label={t('ui.memory_ram_67d2d61')}
              data-testid="superadmin-system-ops-superadmin-system-ops-infrastructure-resource-metrics-progress-bar-2"
            />
          </div>
        ) : (
          <p className="text-xs text-text-secondary">{t('ui.telemetry_unavailable')}</p>
        )}
        <p className="mt-3 text-xs text-text-secondary">
          {t('ui.avg_memory_across_e04817e')} {withMemCount} {t('ui.nodes_9928f23')}{' '}
          {avgMem !== null && avgMem > 80 ? t('ui.high_load_8b43830') : ''}
        </p>
      </article>

      <article className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-success-bg border border-success p-2 text-success-text" aria-hidden="true">
            <HardDrive size={18} strokeWidth={2} />
          </div>
          <h2 className="text-lg font-bold text-text-primary">{t('ui.storage_ssd_7e5e486')}</h2>
        </div>
        <div className="mb-2 flex items-end gap-2 tabular-nums">
          <span className="text-4xl font-extrabold text-text-primary">{displayValue(avgDisk)}</span>
          {avgDisk !== null ? <span className="text-xl font-medium text-text-secondary">{t('ui.text_0bcef9c4')}</span> : null}
        </div>
        {avgDisk !== null ? (
          <div className="h-2 w-full overflow-hidden rounded-full bg-floating">
            <ProgressBar
              value={avgDisk}
              label={t('ui.storage_ssd_7e5e486')}
              data-testid="superadmin-system-ops-superadmin-system-ops-infrastructure-resource-metrics-progress-bar-3"
            />
          </div>
        ) : (
          <p className="text-xs text-text-secondary">{t('ui.telemetry_unavailable')}</p>
        )}
        <p className="mt-3 text-xs text-text-secondary">
          {t('ui.avg_across_ff23f78')} {withDiskCount} {t('ui.storage_volumes_11758e0')}
        </p>
      </article>
    </section>
  );
}
