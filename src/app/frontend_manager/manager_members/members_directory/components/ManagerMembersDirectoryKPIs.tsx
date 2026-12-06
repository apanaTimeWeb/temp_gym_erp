// RESPONSIBILITY: Renders ManagerMembersDirectoryKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useTranslations } from 'next-intl';
import { ShieldAlert } from 'lucide-react';

import { MANAGER_MEMBERS_DIRECTORY_KPI_CONFIG } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_kpi.constants';
import { useFetchMemberStats } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryQueries';
import { useManagerMembersDirectoryLogic } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryLogic';

/** @description Renders the five KPI stat cards (Total, Active, Pending, Expired, Blacklisted) for the Members module. */
export default function ManagerMembersDirectoryKPIs() {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const { data: stats, isPending, isError } = useFetchMemberStats();
  const { statusFilter, setStatusFilter } = useManagerMembersDirectoryLogic();

  const kpiFilterStatusMap: Record<string, string> = {
    total: 'All',
    active: 'ACTIVE',
    pending: 'PENDING',
    expired: 'EXPIRED',
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
      {MANAGER_MEMBERS_DIRECTORY_KPI_CONFIG.map((s) => {
        const targetStatus = kpiFilterStatusMap[s.key] || 'All';
        const isActive = statusFilter === targetStatus;
        const accent = s.color.includes('success')
          ? { surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#121E2D] dark:to-[#0C1220]', border: 'border-emerald-500/40 hover:border-emerald-400/75', topBar: 'from-[#10B981] via-[#34D399] to-transparent', glow: 'bg-emerald-400', stroke: '#34D399' }
          : s.color.includes('warning')
            ? { surface: 'bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#151B2C] dark:to-[#0C1220]', border: 'border-amber-500/40 hover:border-amber-400/75', topBar: 'from-[#F59E0B] via-[#FACC15] to-transparent', glow: 'bg-amber-400', stroke: '#FBBF24' }
            : s.color.includes('danger')
              ? { surface: 'bg-card dark:bg-gradient-to-br dark:from-[#2B121B] dark:via-[#141B2D] dark:to-[#0C1220]', border: 'border-rose-500/40 hover:border-rose-400/75', topBar: 'from-[#F43F5E] via-[#FB7185] to-transparent', glow: 'bg-rose-400', stroke: '#FB7185' }
              : { surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#131D2E] dark:to-[#0C1220]', border: 'border-sky-500/40 hover:border-sky-400/75', topBar: 'from-[#38BDF8] via-[#22D3EE] to-transparent', glow: 'bg-sky-400', stroke: '#38BDF8' };
        return (
          <button
            key={s.labelKey}
            type="button"
            onClick={() => setStatusFilter(isActive && targetStatus !== 'All' ? 'All' : targetStatus)}
            className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 shadow-card border text-left flex items-start justify-between gap-3 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${accent.surface} ${
              isActive && targetStatus !== 'All' ? 'border-primary ring-2 ring-focus-ring' : accent.border
            }`}
          >
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${accent.topBar}`} />
            <span aria-hidden="true" className={`pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${accent.glow}`} />
            <div className="relative min-w-0 flex-1">
              <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider truncate">{t(s.labelKey)}</p>
              {isPending ? <div aria-label={t("COPY_LOADING")} className="h-7 w-16 rounded bg-skeleton-base motion-safe:animate-pulse mt-1.5" /> : isError || !stats ? <p className="text-sm text-danger-text mt-1.5" role="status">{t("TEXT_GENERIC_ERROR")}</p> : <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5">{stats[s.key]}</p>}
            </div>
            <div className={`relative w-10 h-10 rounded-xl border border-white/10 ${s.bg} flex items-center justify-center shrink-0 shadow-sm`}>
              <s.icon size={18} className={s.color} />
            </div>
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setStatusFilter(statusFilter === 'SUSPENDED' ? 'All' : 'SUSPENDED')}
        className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 shadow-card border text-left flex items-start justify-between gap-3 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger bg-card dark:bg-gradient-to-br dark:from-[#2B121B] dark:via-[#141B2D] dark:to-[#0C1220] ${
          statusFilter === 'SUSPENDED' || statusFilter === 'BANNED' ? 'border-danger ring-2 ring-danger' : 'border-rose-500/40 hover:border-rose-400/75'
        }`}
        aria-label="Filter blacklisted and suspended members"
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F43F5E] via-[#FB7185] to-transparent" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 bg-rose-400" />
        <div className="relative min-w-0 flex-1">
          <p className="text-xs text-danger-text font-semibold uppercase tracking-wider truncate">Blacklisted</p>
          <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5">3</p>
        </div>
        <div className="relative w-10 h-10 rounded-xl border border-rose-500/35 bg-danger-bg flex items-center justify-center shrink-0 shadow-sm">
          <ShieldAlert size={18} className="text-danger-text" />
        </div>
      </button>
    </div>
  );
}
