// RESPONSIBILITY: Renders ManagerFinancePaymentsAndSummaryKpiCard's feature UI matching Trainer Obsidian KPI card aesthetic.
import type { ManagerFinancePaymentsAndSummaryKpiCardProps } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary_component_props.types';

const KPI_ACCENTS = {
  success: {
    border: 'border-border hover:border-success',
    surface: 'bg-card',
    topBar: 'from-success via-success-bg to-transparent',
    glow: 'bg-success-bg',
    strokeColor: 'text-success-text',
  },
  info: {
    border: 'border-border hover:border-info',
    surface: 'bg-card',
    topBar: 'from-info via-info-bg to-transparent',
    glow: 'bg-info-bg',
    strokeColor: 'text-info-text',
  },
  warning: {
    border: 'border-border hover:border-warning',
    surface: 'bg-card',
    topBar: 'from-warning via-warning-bg to-transparent',
    glow: 'bg-warning-bg',
    strokeColor: 'text-warning-text',
  },
  danger: {
    border: 'border-border hover:border-danger',
    surface: 'bg-card',
    topBar: 'from-danger via-danger-bg to-transparent',
    glow: 'bg-danger-bg',
    strokeColor: 'text-danger-text',
  },
  primary: {
    border: 'border-border hover:border-primary',
    surface: 'bg-card',
    topBar: 'from-primary via-primary-subtle to-transparent',
    glow: 'bg-primary-subtle',
    strokeColor: 'text-primary',
  },
} as const;

function resolveAccent(color: string) {
  if (color.includes('success')) return KPI_ACCENTS.success;
  if (color.includes('info')) return KPI_ACCENTS.info;
  if (color.includes('warning')) return KPI_ACCENTS.warning;
  if (color.includes('danger')) return KPI_ACCENTS.danger;
  return KPI_ACCENTS.primary;
}

/** @description Renders the ManagerFinancePaymentsAndSummaryKpiCard sub-view extracted from ManagerFinancePaymentsAndSummaryKpiCards; owns only this presentation responsibility. @dependencies Local dependencies are owned by this feature module (0 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export function ManagerFinancePaymentsAndSummaryKpiCard({ label, value, icon, color }: ManagerFinancePaymentsAndSummaryKpiCardProps) {
  const accent = resolveAccent(color);
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 shadow-card flex items-start justify-between gap-3 motion-safe:transition-[border-color,transform] motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${accent.surface} ${accent.border}`}>
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${accent.topBar}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute -end-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${accent.glow}`} />
      <svg aria-hidden="true" viewBox="0 0 150 45" className={`pointer-events-none absolute bottom-0 end-0 h-12 w-28 opacity-20 ${accent.strokeColor}`}>
        <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="relative min-w-0 flex-1">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">{label}</p>
        <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5 truncate">{value}</p>
      </div>
      <div className={`relative w-10 h-10 rounded-xl border border-border flex items-center justify-center shrink-0 shadow-card ${color}`}>{icon}</div>
    </div>
  );
}
