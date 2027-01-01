// RESPONSIBILITY: Renders ManagerExpenseRegisterAndReportingKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { CheckCircle, Clock, IndianRupee, TrendingDown } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';

import { useExpensesStatsQuery } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingQueries';
import { getManagerExpenseRegisterAndReportingErrorMessage } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.domain_error';
import { ManagerExpenseRegisterAndReportingFormatCurrency } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/ManagerExpenseRegisterAndReportingFormatters';

/** @description Renders the ManagerExpenseRegisterAndReportingKPIs summary strip. @dependencies Stats query, locale formatting, and theme tokens. @edge-case Preserves skeleton loading and retryable backend error state. */
export default function ManagerExpenseRegisterAndReportingKPIs() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const locale = useLocale();
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'this_month';
  const startDate = range === 'custom' ? (searchParams.get('startDate') || '') : '';
  const endDate = range === 'custom' ? (searchParams.get('endDate') || '') : '';

  const { data: stats, isPending, isError, error, refetch } = useExpensesStatsQuery({
    range,
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  });

  if (isPending) {
    return (
      <div role="status" aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 motion-safe:animate-pulse" aria-label={t('COPY_LOADING_EXPENSE_CHART')}>
        <div className="h-24 rounded-xl bg-skeleton-base" aria-hidden="true" />
        <div className="h-24 rounded-xl bg-skeleton-base" aria-hidden="true" />
        <div className="h-24 rounded-xl bg-skeleton-base" aria-hidden="true" />
        <div className="h-24 rounded-xl bg-skeleton-base" aria-hidden="true" />
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <div role="alert" className="rounded-lg border border-danger bg-danger-bg p-4 text-sm text-danger-text flex items-center justify-between gap-3">
        <span>{getManagerExpenseRegisterAndReportingErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</span>
        <button
          type="button"
          className="min-h-11 min-w-11 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          onClick={() => {
            void refetch();
          }}
        >
          {t('COPY_RETRY')}
        </button>
      </div>
    );
  }

  const periodLabel = (() => {
    if (range === 'last_month') return t('COPY_EXPENSES_LAST_MONTH');
    if (range === 'last_3_months') return t('COPY_EXPENSES_LAST_3M');
    if (range === 'this_year') return t('COPY_EXPENSES_THIS_YEAR');
    if (range === 'custom') return t('COPY_EXPENSES_CUSTOM');
    return t('COPY_EXPENSES_MONTH');
  })();

  const kpiCards = [
    {
      label: t('COPY_TOTAL_EXPENSES_ALL_TIME'),
      value: ManagerExpenseRegisterAndReportingFormatCurrency(stats.totalAmount, ManagerEnvConfig.currencyCode, locale),
      icon: IndianRupee,
      color: 'text-primary-text',
      bg: 'bg-primary-subtle',
      bar: 'bg-primary',
    },
    {
      label: periodLabel,
      value: ManagerExpenseRegisterAndReportingFormatCurrency(stats.thisMonthAmount, ManagerEnvConfig.currencyCode, locale),
      icon: TrendingDown,
      color: 'text-info-text',
      bg: 'bg-info-bg',
      bar: 'bg-info',
    },
    {
      label: t('COPY_PENDING_DUES'),
      value: ManagerExpenseRegisterAndReportingFormatCurrency(stats.pendingAmount, ManagerEnvConfig.currencyCode, locale),
      icon: Clock,
      color: 'text-danger-text',
      bg: 'bg-danger-bg',
      bar: 'bg-danger',
    },
    {
      label: t('COPY_TOTAL_PAID'),
      value: ManagerExpenseRegisterAndReportingFormatCurrency(stats.paidAmount, ManagerEnvConfig.currencyCode, locale),
      icon: CheckCircle,
      color: 'text-success-text',
      bg: 'bg-success-bg',
      bar: 'bg-success',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpiCards.map((kpi) => (
        <div
          key={kpi.label}
          className="relative overflow-hidden p-5 rounded-2xl border border-border bg-card shadow-card flex items-start justify-between gap-3 group motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5"
        >
          <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${kpi.bar}`} />
          <svg aria-hidden="true" viewBox="0 0 150 45" className={`pointer-events-none absolute bottom-0 end-0 h-12 w-28 opacity-20 ${kpi.color}`}>
            <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative min-w-0 flex-1">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider leading-tight">{kpi.label}</p>
            <p className="text-2xl font-extrabold text-text-primary tabular-nums mt-1.5 whitespace-nowrap">{kpi.value}</p>
          </div>
          <div className={`relative w-10 h-10 rounded-xl border border-border flex items-center justify-center shrink-0 shadow-card ${kpi.bg} ${kpi.color}`}>
            <kpi.icon size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
      ))}
    </div>
  );
}
