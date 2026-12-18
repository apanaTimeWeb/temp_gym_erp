"use client";
// RESPONSIBILITY: KPI cards for the Subscriptions Overview module.
// DATA FLOW: feature data/state and user input → AdminSubscriptionsManagementKPIs → accessible UI/events routed to owning hooks

import { useLocale, useTranslations } from 'next-intl';
import { CreditCard, IndianRupee, FileText, Calendar, TrendingDown, Zap } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import { AdminSubscriptionsFormatCurrency } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewFormatCurrency';
import AdminNavigationLayoutStatCard from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/AdminBillingSubscriptionsOverviewStatCard';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewLogic';

export default function AdminSubscriptionsManagementKPIs() {
  const locale = useLocale();
  const t = useTranslations();
  const { kpis, kpisStatus, retryKpis } = useAdminSubscriptionsLogic();
  const dateSuffix = '';
  if (kpisStatus === 'pending') {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-sm text-secondary" role="status" data-testid="subscriptions-management-subscriptions-management-kp-is-status-region">
        {t('subscriptions.AdminSubscriptionsError.loadingKpis')}
      </div>
    );
  }
  if (kpisStatus === 'error') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-4" role="alert">
        <p className="text-sm text-danger-text">{t('subscriptions.AdminSubscriptionsError.kpiLoadFailed')}</p>
        <button
          type="button"
          onClick={() => void retryKpis()}
          className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="subscriptions-management-subscriptions-management-kp-is-retry-kpis"
        >
          {t('subscriptions.AdminSubscriptionsError.retry')}
        </button>
      </div>
    );
  }
  if (!kpis) {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-sm text-secondary">
        {t('subscriptions.AdminSubscriptionsError.noKpis')}
      </div>
    );
  }

  const fmt = (v: number) => AdminSubscriptionsFormatCurrency(v, undefined, locale);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" data-testid="admin_subscriptions-adminsubscriptionskpis-summary">
      <AdminNavigationLayoutStatCard
        title={t('subscriptions.admin_subscriptions_kpis.auto_currentPlan', { suffix: dateSuffix })}
        value={displayValue(kpis.currentPlan)}
        icon={Zap}
        iconBg="bg-primary-subtle"
        iconColor="text-primary-text"
        testId="admin_subscriptions-adminsubscriptionskpis-kpi-1"
      />
      <AdminNavigationLayoutStatCard
        title={t('subscriptions.admin_subscriptions_kpis.auto_monthlySpend', { suffix: dateSuffix })}
        value={fmt(kpis.monthlySpend)}
        icon={IndianRupee}
        iconBg="bg-success-bg"
        iconColor="text-success-text"
        testId="admin_subscriptions-adminsubscriptionskpis-kpi-2"
      />
      <AdminNavigationLayoutStatCard
        title={t('subscriptions.admin_subscriptions_kpis.auto_totalInvoices', { suffix: dateSuffix })}
        value={kpis.totalInvoices}
        change={t('subscriptions.admin_subscriptions_kpis.auto_allTime')}
        changeType="neutral"
        icon={FileText}
        iconBg="bg-info-bg"
        iconColor="text-info-text"
        testId="admin_subscriptions-adminsubscriptionskpis-kpi-3"
      />
      <AdminNavigationLayoutStatCard
        title={t('subscriptions.admin_subscriptions_kpis.auto_nextBilling', { suffix: dateSuffix })}
        value={fmt(kpis.nextBillingAmount)}
        icon={CreditCard}
        iconBg="bg-primary-subtle"
        iconColor="text-primary-text"
        testId="admin_subscriptions-adminsubscriptionskpis-kpi-4"
      />
      <AdminNavigationLayoutStatCard
        title={t('subscriptions.admin_subscriptions_kpis.auto_daysToRenewal', { suffix: dateSuffix })}
        value={kpis.daysUntilRenewal}
        change={t('subscriptions.admin_subscriptions_kpis.auto_daysRemaining')}
        changeType="neutral"
        icon={Calendar}
        iconBg="bg-warning-bg"
        iconColor="text-warning-text"
        testId="admin_subscriptions-adminsubscriptionskpis-kpi-5"
      />
      <AdminNavigationLayoutStatCard
        title={t('subscriptions.admin_subscriptions_kpis.auto_saveAnnual', { suffix: dateSuffix })}
        value={fmt(kpis.savedWithAnnual)}
        change={t('subscriptions.admin_subscriptions_kpis.auto_vsMonthlyBilling')}
        changeType="up"
        icon={TrendingDown}
        iconBg="bg-success-bg"
        iconColor="text-success-text"
        testId="admin_subscriptions-adminsubscriptionskpis-kpi-6"
      />
    </div>
  );
}
