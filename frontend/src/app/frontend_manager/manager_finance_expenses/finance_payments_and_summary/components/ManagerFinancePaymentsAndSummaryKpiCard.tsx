// RESPONSIBILITY: Renders ManagerFinancePaymentsAndSummaryKpiCard's feature UI using solid semantic accent tokens.
import type { ManagerFinancePaymentsAndSummaryKpiCardProps } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary_component_props.types';

const KPI_ACCENTS = {
  success: {
    border: 'border-border hover:border-success',
    surface: 'bg-card',
    topBar: 'bg-success',
    strokeColor: 'text-success-text',
  },
  info: {
    border: 'border-border hover:border-info',
    surface: 'bg-card',
    topBar: 'bg-info',
    strokeColor: 'text-info-text',
  },
  warning: {
    border: 'border-border hover:border-warning',
    surface: 'bg-card',
    topBar: 'bg-warning',
    strokeColor: 'text-warning-text',
  },
  danger: {
    border: 'border-border hover:border-danger',
    surface: 'bg-card',
    topBar: 'bg-danger',
    strokeColor: 'text-danger-text',
  },
  primary: {
    border: 'border-border hover:border-primary',
    surface: 'bg-card',
    topBar: 'bg-primary',
    strokeColor: 'text-primary-text',
  },
} as const;

function resolveAccent(color: string) {
  if (color.includes('success')) return KPI_ACCENTS.success;
  if (color.includes('info')) return KPI_ACCENTS.info;
  if (color.includes('warning')) return KPI_ACCENTS.warning;
  if (color.includes('danger')) return KPI_ACCENTS.danger;
  return KPI_ACCENTS.primary;
}

/** @description Renders the ManagerFinancePaymentsAndSummaryKpiCard sub-view extracted from ManagerFinancePaymentsAndSummaryKpiCards; owns only this presentation responsibility. @dependencies Local dependencies are owned by this feature module (0 documented module/import dependencies). @edge-case Preserves solid semantic theme tokens without gradients or raw colors. */
export function ManagerFinancePaymentsAndSummaryKpiCard({ label, value, icon, color }: ManagerFinancePaymentsAndSummaryKpiCardProps) {
  const accent = resolveAccent(color);
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 shadow-card flex items-start justify-between gap-3 motion-safe:transition-[border-color,transform] motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${accent.surface} ${accent.border}`}>
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.topBar}`} />
      <div className="relative min-w-0 flex-1">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider leading-tight">{label}</p>
        <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5 whitespace-nowrap">{value}</p>
      </div>
      <div className={`relative w-10 h-10 rounded-xl border border-border flex items-center justify-center shrink-0 shadow-card ${color}`}>{icon}</div>
    </div>
  );
}
