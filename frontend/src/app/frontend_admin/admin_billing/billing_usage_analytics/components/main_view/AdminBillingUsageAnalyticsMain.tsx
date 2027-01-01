"use client";
// RESPONSIBILITY: Main entry point for Admin Usage & Subscription page. Composes metric cards and plan cards.
// DATA FLOW: feature data/state and user input → AdminBillingUsageAnalyticsMain → accessible UI/events routed to owning hooks (admin_usage/usage_analytics/components/main_view/AdminBillingUsageAnalyticsMain.tsx)

import AdminUsageAlert from '@/app/frontend_admin/admin_billing/billing_usage_analytics/components/alert/AdminBillingUsageAnalyticsAlert';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import { formatDate } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/utils/AdminBillingUsageAnalyticsFormatters';

import { useRef } from 'react';
import { RefreshCw, Calendar, CreditCard } from 'lucide-react';
import AdminUsageMetricCard from '@/app/frontend_admin/admin_billing/billing_usage_analytics/components/metric_card/AdminBillingUsageAnalyticsMetricCard';
import AdminUsagePlanCard from '@/app/frontend_admin/admin_billing/billing_usage_analytics/components/plan_card/AdminBillingUsageAnalyticsPlanCard';
import { useAdminUsageLogic } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/hooks/useAdminBillingUsageAnalyticsLogic';
import { AdminUsageFormatCurrency } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/utils/AdminBillingUsageAnalyticsFormatCurrency';
import { AdminBillingUsageAnalyticsSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/components/shell/AdminBillingUsageAnalyticsSectionErrorBoundary';
import AdminBillingUsageAnalyticsToastViewport from '@/app/frontend_admin/admin_billing/billing_usage_analytics/components/feedback/AdminBillingUsageAnalyticsToastViewport';

/**
 * AdminBillingUsageAnalyticsMain renders the admin usage main UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminBillingUsageAnalyticsMain: Main entry point for Admin Usage & Subscription page. Composes metric cards and plan cards.
 * @dependencies Consumes AdminUsageFormatters, AdminUsageMetricCard, AdminUsagePlanCard, useAdminUsageLogic, AdminUsageFormatCurrency.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminBillingUsageAnalyticsMain() {
  const locale = useLocale();
  const t = useTranslations();

  const { data, metrics, planTiers, refresh, status, isFetching, error, requestUpgrade, pendingUpgradePlan } = useAdminUsageLogic();
  const planCardRef = useRef<HTMLDivElement>(null);

  if (status === 'error' && !data) {
    return (
      <>
        <main className="min-h-full p-4 sm:p-6 bg-page text-text-primary space-y-4">
          <h1 className="text-2xl font-bold">{t('admin_billing_usage_analytics.pageTitle')}</h1>
          <section role="alert" className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-danger-text">{error || t('usage.admin_usage_main.loadError')}</p>
            <button type="button" onClick={() => void refresh()} className="mt-3 min-h-11 min-w-11 rounded-lg border border-border px-4 text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="usage-analytics-usage-analytics-main-refresh">{t('usage.admin_usage_main.retry')}</button>
          </section>
        </main>
        <AdminBillingUsageAnalyticsToastViewport />
      </>
    );
  }

  const handleUpgrade = () => {
    planCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <AdminBillingUsageAnalyticsSectionErrorBoundary sectionName="alert">
        <AdminUsageAlert />
      </AdminBillingUsageAnalyticsSectionErrorBoundary>
      <main className="min-h-full pb-10 bg-page text-text-primary">
        <div className="p-4 sm:p-6 space-y-6">
          <h1 className="text-2xl font-bold">{t('admin_billing_usage_analytics.pageTitle')}</h1>
          {status === 'pending' && !data ? (
            <div role="status" aria-live="polite" aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" aria-label={t('usage.admin_usage_main.text_435f18dc05')} data-testid="usage-analytics-usage-analytics-main-status-region">
              {['usage-1', 'usage-2', 'usage-3', 'usage-4', 'usage-5', 'usage-6'].map((skeletonId) => <div key={skeletonId} className="h-28 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />)}
            </div>
          ) : null}

          {/* Current Plan Banner */}
          <div className="relative overflow-hidden bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-warning to-transparent" />
            <div className="flex items-center gap-4 min-w-0">
              <div className="p-3 bg-primary-subtle rounded-xl shrink-0">
                <CreditCard size={18} className="text-primary-text" aria-hidden="true" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-secondary uppercase tracking-wider font-semibold">{t('usage.admin_usage_main.text_440a9f2ca1')}</p>
                <p className="text-xl font-bold text-text-primary truncate">{displayValue(data?.planName)}</p>
                <p className="text-sm text-secondary mt-0.5 tabular-nums">{data ? AdminUsageFormatCurrency(data.monthlyPrice, data.currency, locale) : '—'} {t('usage.admin_usage_main.text_f7fa5df80f')}</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center gap-2 text-sm text-secondary">
                <Calendar size={18} className="text-warning-text shrink-0" aria-hidden="true" strokeWidth={2} />
                <span>{t('usage.admin_usage_main.text_78906379a6')} <span className="font-semibold text-text-primary">{data?.billingCycleEnd ? formatDate(data.billingCycleEnd, locale) : t('usage.admin_usage_main.auto_bde13e461c')}</span></span>
              </div>
              <button type="button"
                onClick={() => void refresh()}
                disabled={isFetching}
                className="flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 border border-border rounded-xl text-sm font-medium text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out min-h-11 min-w-11"
               data-testid="admin_usage-admin_usage-main-click">
                <RefreshCw size={18} className={isFetching ? 'motion-safe:animate-spin' : ''} aria-hidden="true" strokeWidth={2} />
                {t('usage.admin_usage_main.text_56e3badc4e')}</button>
              {status === 'error' && data && <p role="alert" className="text-xs text-danger-text">{error || t('usage.admin_usage_main.loadError')}</p>}
            </div>
          </div>

          {/* Usage Metrics Grid */}
          <AdminBillingUsageAnalyticsSectionErrorBoundary sectionName="metrics">
            <div>
              <h2 className="text-sm font-bold text-text-primary mb-3 uppercase tracking-wider">{t('usage.admin_usage_main.text_eb5ad770f5')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {metrics.map((m) => (
                  <AdminUsageMetricCard key={m.label} metric={m} onUpgrade={handleUpgrade} />
                ))}
              </div>
            </div>
          </AdminBillingUsageAnalyticsSectionErrorBoundary>

          {/* Plan Comparison */}
          <AdminBillingUsageAnalyticsSectionErrorBoundary sectionName="plans">
            <div ref={planCardRef}>
              <AdminUsagePlanCard planTiers={planTiers} currency={data?.currency} onRequestUpgrade={requestUpgrade} pendingUpgradePlan={pendingUpgradePlan} />
            </div>
          </AdminBillingUsageAnalyticsSectionErrorBoundary>
        </div>
      </main>
      <AdminBillingUsageAnalyticsToastViewport />
    </>
  );
}
