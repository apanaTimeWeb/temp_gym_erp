"use client";
// RESPONSIBILITY: Renders Admin Sales revenue, member-trend, and referral-source charts using ApexCharts.
// DATA FLOW: feature data/state and user input → AdminSalesAnalyticsOverview → accessible UI/events routed to owning hooks (admin_sales/sales_overview/components/overview/AdminSalesAnalyticsOverview.tsx)

import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { RefreshCw } from 'lucide-react';
import { AdminSalesFormatCurrency } from '@/app/frontend_admin/admin_sales/sales_overview/utils/AdminSalesOverviewFormatCurrency';
import { formatKPI } from '@/app/frontend_admin/admin_sales/sales_overview/utils/AdminSalesOverviewFormatters';
import { ADMIN_CHART_THEME } from '@/app/frontend_admin/admin_sales/sales_overview/utils/AdminSalesOverviewChartThemeTokens';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_overview/hooks/useAdminSalesOverviewLogic';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

/**
 * @description AdminSalesAnalyticsOverview renders the SalesAnalyticsOverview interface for its owning feature.
 * @dependencies Uses feature-local hooks and zero-business UI primitives.
 * @edge-case Preserves contract-defined loading, empty, error, permission, and recovery states.
 */
export default function AdminSalesAnalyticsOverview() {
  const locale = useLocale();
  const t = useTranslations();
  const {
    overviewData, referralData, overviewStatus, overviewError, retryOverview, isCustomRangeBlocked,
    referralStatus, referralError, retryReferrals,
  } = useAdminSalesLogic();

  const errorState = (message: string, retry: () => Promise<unknown>) => (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-4 text-danger-text">
      <p>{message}</p>
      <button type="button" onClick={() => void retry()} className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-md border border-border bg-card px-4 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base" data-testid="sales-analytics-sales-analytics-overview-retry">
        <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />{t('sales.SalesError.text_042c862e44')}
      </button>
    </div>
  );
  const skeleton = <div className="h-64 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" aria-busy="true" />;

  if (isCustomRangeBlocked) return <div role="status" className="rounded-xl border border-border bg-card p-5 text-secondary" data-testid="admin_sales-overview-invalid-range">{t('sales.AdminSalesDateFilterDropdown.customRangeHelp')}</div>;

  const getMinorDivisor = (currencyCode?: string) => {
    if (!currencyCode || !/^[A-Z]{3}$/.test(currencyCode)) return 100;
    try {
      const fractionDigits = new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode }).resolvedOptions().maximumFractionDigits ?? 2;
      return 10 ** fractionDigits;
    } catch {
      return 100;
    }
  };
  const months = overviewData.map((item) => item.date);
  const revenue = overviewData.map((item) => item.revenue / getMinorDivisor(item.currency));
  const members = overviewData.map((item) => item.newMembers);
  const pieLabels = referralData.map((item) => item.source);
  const pieSeries = referralData.map((item) => item.revenue / getMinorDivisor(item.currency));

  return <div className="space-y-6">
    {overviewStatus === 'pending' ? skeleton : overviewStatus === 'error' ? errorState(overviewError || t('sales.admin_sales_overview.text_41bdcad919'), retryOverview) : overviewData.length === 0 ? <p className="rounded-xl border border-border bg-card p-5 text-center text-secondary" role="status" data-testid="admin_sales-overview-empty">{t('sales.admin_sales_overview.auto_noOverviewData')}</p> : (
      <>
        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card p-5 shadow-card">
          <h2 className="mb-4 font-bold text-text-primary">{t('sales.admin_sales_overview.text_762e600e5f')}</h2>
          <ReactApexChart type="bar" height={288} width="100%" options={{ chart: { toolbar: { show: false } }, xaxis: { categories: months, labels: { style: { colors: ADMIN_CHART_THEME.textSecondary } } }, yaxis: { labels: { formatter: (value: number) => formatKPI(value, locale), style: { colors: ADMIN_CHART_THEME.textSecondary } } }, dataLabels: { enabled: false }, grid: { borderColor: ADMIN_CHART_THEME.border }, tooltip: { y: { formatter: (value: number, opts?: { dataPointIndex?: number }) => { const currency = overviewData[opts?.dataPointIndex ?? 0]?.currency ?? overviewData[0]?.currency; return AdminSalesFormatCurrency(Math.round(value * getMinorDivisor(currency)), currency, locale); } } } }} series={[{ name: t('sales.admin_sales_overview.series_revenue'), data: revenue }]} />
        </div>
        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card p-5 shadow-card">
          <h2 className="mb-4 font-bold text-text-primary">{t('sales.admin_sales_overview.text_c7474256e3')}</h2>
          <ReactApexChart type="area" height={256} width="100%" options={{ chart: { toolbar: { show: false } }, xaxis: { categories: months, labels: { style: { colors: ADMIN_CHART_THEME.textSecondary } } }, yaxis: { labels: { style: { colors: ADMIN_CHART_THEME.textSecondary } } }, dataLabels: { enabled: false }, stroke: { curve: 'smooth', width: 3 }, fill: { opacity: 0.25 }, grid: { borderColor: ADMIN_CHART_THEME.border }, tooltip: { y: { formatter: (value: number) => formatKPI(value, locale) } } }} series={[{ name: t('sales.admin_sales_overview.remaining_newMembers'), data: members }]} />
        </div>
      </>
    )}
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card p-5 shadow-card">
      <h2 className="mb-4 font-bold text-text-primary">{t('sales.admin_sales_overview.text_6f62ec7108')}</h2>
      {referralStatus === 'pending' ? <div className="h-56 rounded-lg bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" aria-busy="true" /> : referralStatus === 'error' ? errorState(referralError || t('sales.admin_sales_overview.text_41bdcad919'), retryReferrals) : referralData.length === 0 ? <p className="py-10 text-center text-secondary">{t('sales.admin_sales_overview.auto_noReferralData')}</p> : (
        <ReactApexChart type="donut" height={256} width="100%" options={{ labels: pieLabels, chart: { toolbar: { show: false } }, legend: { position: 'bottom', labels: { colors: ADMIN_CHART_THEME.textSecondary } }, dataLabels: { enabled: false }, tooltip: { y: { formatter: (value: number, opts?: { dataPointIndex?: number }) => { const currency = referralData[opts?.dataPointIndex ?? 0]?.currency ?? referralData[0]?.currency; return AdminSalesFormatCurrency(Math.round(value * getMinorDivisor(currency)), currency, locale); } } } }} series={pieSeries} />
      )}
    </div>
  </div>;
}
