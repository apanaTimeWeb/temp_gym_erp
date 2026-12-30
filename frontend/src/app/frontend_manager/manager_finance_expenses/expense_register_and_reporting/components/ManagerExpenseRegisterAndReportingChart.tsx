// RESPONSIBILITY: Renders ManagerExpenseRegisterAndReportingChart's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';

import { useLocale, useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerInfrastructureMounted } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureMounted';

import { MANAGER_EXPENSE_CHART_COLORS } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting_chart.constants';
import { useExpensesListQuery } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingQueries';
import { getManagerExpenseRegisterAndReportingErrorMessage } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.domain_error';
import {
  ManagerExpenseRegisterAndReportingFormatCurrency,
  ManagerExpenseRegisterAndReportingFormatKpi,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/ManagerExpenseRegisterAndReportingFormatters';

const Chart = dynamic(() => import('react-apexcharts'), {
  ssr: false,
  loading: () => <div className="h-64 rounded-xl bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />,
});

function resolveCurrencyDivisor(locale: string, currencyCode: string): number {
  const digits =
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  return 10 ** digits;
}

/** @description Renders the category distribution bar chart and summary totals for the Expenses report tab. @dependencies Dynamic react-apexcharts, expenses query, locale formatters. @edge-case Preserves loading, empty, and retryable error states. */
export default function ManagerExpenseRegisterAndReportingChart() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const locale = useLocale();
  const mounted = useManagerInfrastructureMounted();
  const tooltipTheme: 'dark' | 'light' = mounted && typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'this_month';
  const startDate = range === 'custom' ? (searchParams.get('startDate') || '') : '';
  const endDate = range === 'custom' ? (searchParams.get('endDate') || '') : '';

  const { data, isPending, isError, error, refetch } = useExpensesListQuery({
    limit: '1000',
    range,
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  });
  const expenses = useMemo(() => data?.expenses ?? [], [data?.expenses]);

  const chartData = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    expenses.forEach((exp) => {
      const cat = exp.category || 'Other';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + exp.amount;
    });
    return Object.keys(categoryTotals)
      .map((category) => ({ name: category, value: categoryTotals[category] }))
      .sort((a, b) => (b.value || 0) - (a.value || 0));
  }, [expenses]);

  if (isPending) {
    return (
      <div role="status" aria-busy="true" className="min-h-72 space-y-4 p-4" aria-label={t('COPY_LOADING_EXPENSE_CHART')}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-hidden="true">
          {['expense-kpi-a', 'expense-kpi-b', 'expense-kpi-c'].map((key) => (
            <div key={key} className="h-20 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="min-h-72 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-danger-text font-medium">{getManagerExpenseRegisterAndReportingErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
        <button
          type="button"
          className="min-h-11 min-w-11 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          onClick={() => {
            void refetch();
          }}
        >
          {t('COPY_RETRY')}
        </button>
      </div>
    );
  }

  if (chartData.length === 0) {
    return (
      <div className="min-h-72 flex items-center justify-center p-6">
        <p className="text-text-secondary font-medium">{t('COPY_NO_EXPENSE_DATA_AVAILABLE_CHART')}</p>
      </div>
    );
  }

  const totalThisMonth = chartData.reduce((acc, curr) => acc + (curr.value || 0), 0);
  const highestCategory = chartData[0] ?? null;

  const currencyDivisor = resolveCurrencyDivisor(locale, ManagerEnvConfig.currencyCode);

  const options = {
    chart: { background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
    colors: chartData.map((_, i) => MANAGER_EXPENSE_CHART_COLORS[i % MANAGER_EXPENSE_CHART_COLORS.length]) as string[],
    plotOptions: { bar: { borderRadius: 4, distributed: true } },
    grid: { borderColor: 'var(--chart-grid)', strokeDashArray: 4 },
    tooltip: {
      theme: tooltipTheme,
      y: { formatter: (v: number) => ManagerExpenseRegisterAndReportingFormatCurrency(Math.round(v * currencyDivisor), ManagerEnvConfig.currencyCode, locale) },
    },
    xaxis: {
      categories: chartData.map((d) => d.name),
      labels: { style: { colors: 'var(--text-secondary)', fontSize: '12px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: 'var(--text-secondary)', fontSize: '12px' },
        formatter: (v: number) => ManagerExpenseRegisterAndReportingFormatKpi(v, locale),
      },
    },
    dataLabels: { enabled: false },
    legend: { show: false },
  };

  return (
    <div className="relative overflow-hidden flex flex-col h-full w-full p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-card">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" aria-hidden="true" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-6">
        <div className="p-4 bg-page rounded-xl border border-border">
          <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">{t('COPY_TOTAL_TRACKED_EXPENSES')}</p>
          <p className="text-2xl font-black tabular-nums text-danger-text">
            {ManagerExpenseRegisterAndReportingFormatCurrency(totalThisMonth, ManagerEnvConfig.currencyCode, locale)}
          </p>
        </div>
        <div className="p-4 bg-page rounded-xl border border-border">
          <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">{t('COPY_HIGHEST_CATEGORY')}</p>
          <p className="text-xl sm:text-2xl font-black tabular-nums text-warning-text break-words">
            {highestCategory
              ? `${highestCategory.name} (${ManagerExpenseRegisterAndReportingFormatCurrency(highestCategory.value || 0, ManagerEnvConfig.currencyCode, locale)})`
              : t('COPY_N')}
          </p>
        </div>
        <div className="p-4 bg-page rounded-xl border border-border">
          <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">{t('COPY_TOTAL_CATEGORIES')}</p>
          <p className="text-2xl font-black tabular-nums text-text-primary">{chartData.length}</p>
        </div>
      </div>

      <p className="sr-only">{t('COPY_EXPENSE_REPORT')}: {chartData.map((item) => `${item.name}: ${item.value ?? 0}`).join(', ')}</p>
      <div className="flex-1 min-h-72 w-full" role="img" aria-label={t('COPY_EXPENSE_REPORT')}>
        <Chart type="bar" height="100%" options={options} series={[{ name: t('COPY_AMOUNT'), data: chartData.map((d) => (d.value || 0) / currencyDivisor) }]} />
      </div>
    </div>
  );
}
