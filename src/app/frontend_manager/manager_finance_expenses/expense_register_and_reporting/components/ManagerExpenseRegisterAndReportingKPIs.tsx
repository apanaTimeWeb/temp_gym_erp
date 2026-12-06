// RESPONSIBILITY: Renders ManagerExpenseRegisterAndReportingKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { IndianRupee, TrendingDown, Clock, CheckCircle } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';

import { useExpensesStatsQuery } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingQueries';
import { ManagerExpenseRegisterAndReportingFormatCurrency } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/ManagerExpenseRegisterAndReportingFormatters';


/** @description Renders the ManagerExpenseRegisterAndReportingKPIs component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (3 documented module/import dependencies).. @edge-case Preserves error state. */
export default function ManagerExpenseRegisterAndReportingKPIs() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const locale = useLocale();
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'this_month';

  const { data: stats, isPending, isError, refetch } = useExpensesStatsQuery({ range });

  if (isPending) return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 motion-safe:animate-pulse" aria-label={t('COPY_LOADING_EXPENSE_CHART')}><div className="h-24 rounded-xl bg-input"/><div className="h-24 rounded-xl bg-input"/><div className="h-24 rounded-xl bg-input"/><div className="h-24 rounded-xl bg-input"/></div>;
  if (isError || !stats) return <div role="alert" className="rounded-lg border border-danger p-4 text-sm text-danger-text">{t('TEXT_GENERIC_ERROR')} <button type="button" className="min-h-11 underline" onClick={() => void refetch()}>{t('COPY_RETRY')}</button></div>;

  const periodLabel = (() => {
    if (range === 'last_month') return "Expenses (Last Month)";
    if (range === 'last_3_months') return "Expenses (Last 3M)";
    if (range === 'this_year') return "Expenses (This Year)";
    if (range === 'custom') return "Expenses (Selected Period)";
    return t("COPY_EXPENSES_MONTH");
  })();

  const KPI_CARDS = [
    {
      label: t("COPY_TOTAL_EXPENSES_ALL_TIME"),
      value: ManagerExpenseRegisterAndReportingFormatCurrency(stats.totalAmount, ManagerEnvConfig.currencyCode, locale),
      icon: IndianRupee,
      color: 'text-primary',
      bg: 'bg-primary-subtle',
      border: 'border-orange-500/40 hover:border-orange-400/75',
      surface: 'bg-card dark:bg-gradient-to-br dark:from-[#2B1513] dark:via-[#141B2D] dark:to-[#0C1220]',
      topBar: 'from-[#FF5A1F] via-[#FB923C] to-transparent',
      glow: 'bg-orange-500',
      stroke: '#FF5A1F',
    },
    {
      label: periodLabel,
      value: ManagerExpenseRegisterAndReportingFormatCurrency(stats.thisMonthAmount, ManagerEnvConfig.currencyCode, locale),
      icon: TrendingDown,
      color: 'text-info-text',
      bg: 'bg-info-bg',
      border: 'border-sky-500/40 hover:border-sky-400/75',
      surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#131D2E] dark:to-[#0C1220]',
      topBar: 'from-[#38BDF8] via-[#22D3EE] to-transparent',
      glow: 'bg-sky-400',
      stroke: '#38BDF8',
    },
    {
      label: t("COPY_PENDING_DUES"),
      value: ManagerExpenseRegisterAndReportingFormatCurrency(stats.pendingAmount, ManagerEnvConfig.currencyCode, locale),
      icon: Clock,
      color: 'text-danger-text',
      bg: 'bg-danger-bg',
      border: 'border-rose-500/40 hover:border-rose-400/75',
      surface: 'bg-card dark:bg-gradient-to-br dark:from-[#2B121B] dark:via-[#141B2D] dark:to-[#0C1220]',
      topBar: 'from-[#F43F5E] via-[#FB7185] to-transparent',
      glow: 'bg-rose-400',
      stroke: '#FB7185',
    },
    {
      label: t("COPY_TOTAL_PAID"),
      value: ManagerExpenseRegisterAndReportingFormatCurrency(stats.paidAmount, ManagerEnvConfig.currencyCode, locale),
      icon: CheckCircle,
      color: 'text-success-text',
      bg: 'bg-success-bg',
      border: 'border-emerald-500/40 hover:border-emerald-400/75',
      surface: 'bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#121E2D] dark:to-[#0C1220]',
      topBar: 'from-[#10B981] via-[#34D399] to-transparent',
      glow: 'bg-emerald-400',
      stroke: '#34D399',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {KPI_CARDS.map((kpi) => (
        <div key={kpi.label} className={`relative overflow-hidden p-5 rounded-2xl border shadow-card flex items-start justify-between gap-3 group motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${kpi.surface} ${kpi.border}`}>
          <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${kpi.topBar}`} />
          <span aria-hidden="true" className={`pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${kpi.glow}`} />
          <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 right-0 h-12 w-28 opacity-20">
            <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke={kpi.stroke} strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative min-w-0 flex-1">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">{kpi.label}</p>
            <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5 truncate">{kpi.value}</p>
          </div>
          <div className={`relative w-10 h-10 rounded-xl border border-white/10 flex items-center justify-center shrink-0 shadow-sm ${kpi.bg} ${kpi.color}`}>
            <kpi.icon size={18} />
          </div>
        </div>
      ))}
    </div>
  );
}
