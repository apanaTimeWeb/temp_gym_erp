// RESPONSIBILITY: Renders ManagerFinancePaymentsAndSummaryKpiCard's feature UI matching Trainer Obsidian KPI card aesthetic.
import type { ManagerFinancePaymentsAndSummaryKpiCardProps } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary_component_props.types';

const KPI_ACCENTS = {
  success: {
    border: 'border-emerald-500/40 hover:border-emerald-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#121E2D] dark:to-[#0C1220]',
    topBar: 'from-[#10B981] via-[#34D399] to-transparent',
    glow: 'bg-emerald-400',
    stroke: '#34D399',
  },
  info: {
    border: 'border-sky-500/40 hover:border-sky-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#131D2E] dark:to-[#0C1220]',
    topBar: 'from-[#38BDF8] via-[#22D3EE] to-transparent',
    glow: 'bg-sky-400',
    stroke: '#38BDF8',
  },
  warning: {
    border: 'border-amber-500/40 hover:border-amber-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#151B2C] dark:to-[#0C1220]',
    topBar: 'from-[#F59E0B] via-[#FACC15] to-transparent',
    glow: 'bg-amber-400',
    stroke: '#FBBF24',
  },
  danger: {
    border: 'border-rose-500/40 hover:border-rose-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#2B121B] dark:via-[#141B2D] dark:to-[#0C1220]',
    topBar: 'from-[#F43F5E] via-[#FB7185] to-transparent',
    glow: 'bg-rose-400',
    stroke: '#FB7185',
  },
  primary: {
    border: 'border-orange-500/40 hover:border-orange-400/75',
    surface: 'bg-card dark:bg-gradient-to-br dark:from-[#2B1513] dark:via-[#141B2D] dark:to-[#0C1220]',
    topBar: 'from-[#FF5A1F] via-[#FB923C] to-transparent',
    glow: 'bg-orange-500',
    stroke: '#FF5A1F',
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
    <div className={`relative overflow-hidden rounded-2xl border p-5 shadow-card flex items-start justify-between gap-3 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${accent.surface} ${accent.border}`}>
      <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${accent.topBar}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${accent.glow}`} />
      <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 right-0 h-12 w-28 opacity-20">
        <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke={accent.stroke} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="relative min-w-0 flex-1">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">{label}</p>
        <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5 truncate">{value}</p>
      </div>
      <div className={`relative w-10 h-10 rounded-xl border border-white/10 flex items-center justify-center shrink-0 shadow-sm ${color}`}>{icon}</div>
    </div>
  );
}
