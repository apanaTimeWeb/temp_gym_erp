"use client";
// RESPONSIBILITY: Renders ManagerInquiriesPipelineKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
import { MANAGER_INQUIRIES_PIPELINE_KPI_CONFIG } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_kpi.constants';
import { useManagerInquiriesPipelineLogic } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic';
import { ManagerInquiriesPipelineFormatNumber } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineFormatters';


/** @description Renders the ManagerInquiriesPipelineKPIs component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (3 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerInquiriesPipelineKPIs() {
  const { stats, isPending, dateFilter, statusFilter, setStatusFilter } = useManagerInquiriesPipelineLogic();

  if (isPending && !stats) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((skeletonCard) => (
          <div key={`skeleton-card-${skeletonCard}`} className="bg-card rounded-xl p-4 shadow-card border border-border flex items-center gap-3 motion-safe:animate-pulse motion-safe:transition-all motion-safe:duration-200 ease-in-out motion-safe:hover:-translate-y-1">
            <div className="w-10 h-10 rounded-xl bg-input" />
            <div className="space-y-2">
              <div className="h-3 w-20 bg-input rounded" />
              <div className="h-5 w-10 bg-input rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const getKpiLabel = (item: (typeof MANAGER_INQUIRIES_PIPELINE_KPI_CONFIG)[number]) => {
    if (item.key === 'total') {
      if (dateFilter === 'this_month') return 'Total Inquiries (This Month)';
      if (dateFilter === 'last_month') return 'Total Inquiries (Last Month)';
      if (dateFilter === 'last_3_months') return 'Total Inquiries (Last 3M)';
      if (dateFilter === 'this_year') return 'Total Inquiries (This Year)';
    }
    return item.label;
  };

  const kpiFilterMap: Record<string, string> = {
    total: 'All',
    new: 'NEW',
    followUp: 'FOLLOW_UP',
    converted: 'CONVERTED',
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {MANAGER_INQUIRIES_PIPELINE_KPI_CONFIG.map((item) => {
        const targetStatus = kpiFilterMap[item.key] || 'All';
        const isActive = statusFilter === targetStatus;
        const accent = item.color.includes('success')
          ? { surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#121E2D] dark:to-[#0C1220]', border: 'border-emerald-500/40 hover:border-emerald-400/75', topBar: 'from-[#10B981] via-[#34D399] to-transparent', glow: 'bg-emerald-400', stroke: '#34D399' }
          : item.color.includes('warning')
            ? { surface: 'bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#151B2C] dark:to-[#0C1220]', border: 'border-amber-500/40 hover:border-amber-400/75', topBar: 'from-[#F59E0B] via-[#FACC15] to-transparent', glow: 'bg-amber-400', stroke: '#FBBF24' }
            : item.color.includes('info')
              ? { surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#131D2E] dark:to-[#0C1220]', border: 'border-sky-500/40 hover:border-sky-400/75', topBar: 'from-[#38BDF8] via-[#22D3EE] to-transparent', glow: 'bg-sky-400', stroke: '#38BDF8' }
              : { surface: 'bg-card dark:bg-gradient-to-br dark:from-[#2B1513] dark:via-[#141B2D] dark:to-[#0C1220]', border: 'border-orange-500/40 hover:border-orange-400/75', topBar: 'from-[#FF5A1F] via-[#FB923C] to-transparent', glow: 'bg-orange-500', stroke: '#FF5A1F' };
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => setStatusFilter(isActive && targetStatus !== 'All' ? 'All' : targetStatus)}
            className={`relative overflow-hidden rounded-2xl p-5 shadow-card border text-left flex items-start justify-between gap-3 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${accent.surface} ${
              isActive && targetStatus !== 'All' ? 'border-primary ring-2 ring-focus-ring' : accent.border
            }`}
          >
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${accent.topBar}`} />
            <span aria-hidden="true" className={`pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${accent.glow}`} />
            <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 right-0 h-12 w-28 opacity-20">
              <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke={accent.stroke} strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <div className="relative min-w-0 flex-1">
              <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider truncate">{getKpiLabel(item)}</p>
              <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-1.5">{ManagerInquiriesPipelineFormatNumber(stats[item.key])}</p>
            </div>
            <div className={`relative w-10 h-10 rounded-xl border border-white/10 ${item.bg} flex items-center justify-center shrink-0 shadow-sm`}>
              <item.icon size={18} className={item.color} />
            </div>
          </button>
        );
      })}
    </div>
  );
}
