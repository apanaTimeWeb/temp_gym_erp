"use client";
// RESPONSIBILITY: Main client shell for Subscriptions Overview; owns the single useAdminSubscriptionsLogic instance, mounts ConfirmProvider, SectionErrorBoundary, and ToastViewport.
// DATA FLOW: Route Server Component page.tsx -> Main -> ConfirmProvider -> Overview card + SectionErrorBoundary(KPIs) + ToastViewport.

import { Calendar, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import AdminSubscriptionsManagementKPIs from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/kpis/AdminBillingSubscriptionsOverviewKPIs';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewLogic';
import { AdminSubscriptionsFormatCurrency } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewFormatCurrency';
import { formatDate } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewFormatters';
import { PLAN_TIER_STYLES } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/constants/AdminBillingSubscriptionsOverviewConstants';
import { AdminNavigationLayoutConfirmProvider as AdminBillingLocalConfirmProvider } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/feedback/AdminBillingSubscriptionsOverviewConfirmProvider';
import { AdminBillingSubscriptionsOverviewSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/shell/AdminBillingSubscriptionsOverviewSectionErrorBoundary';
import AdminBillingSubscriptionsOverviewToastViewport from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/feedback/AdminBillingSubscriptionsOverviewToastViewport';
import { extractSafeOverviewErrorMessage } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewSafeError';

function AdminBillingSubscriptionsOverviewContent() {
  const locale = useLocale();
  const t = useTranslations();
  const logic = useAdminSubscriptionsLogic();
  const { subscription, toggleAutoRenew, togglingAutoRenew, retrySubscription, status, subscriptionError } = logic;
  const tierStyle = subscription ? PLAN_TIER_STYLES[subscription.tier] : PLAN_TIER_STYLES['growth'];
  const safeDetail = status === 'error' ? extractSafeOverviewErrorMessage(subscriptionError, '') : '';

  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <h1 className="text-2xl font-bold">{t('subscriptions.admin_subscriptions_main.auto_tabOverview')}</h1>
      {subscription && (
        <section
          className={`flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between ${tierStyle?.border || 'border-border'}`}
          aria-label={t('subscriptions.admin_subscriptions_main.text_440a9f2ca1')}
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className={`rounded-xl p-3 border border-border shrink-0 ${tierStyle?.bg || 'bg-card'}`}>
              <Calendar size={18} strokeWidth={2} className={tierStyle?.text || 'text-text-primary'} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-secondary">{t('subscriptions.admin_subscriptions_main.text_440a9f2ca1')}</p>
              <p className="text-xl font-bold text-text-primary truncate">{displayValue(subscription.planName)}</p>
              <p className="mt-0.5 text-sm text-secondary tabular-nums">
                {AdminSubscriptionsFormatCurrency(subscription.monthlyPrice, subscription.currency, locale)}
                {t('subscriptions.admin_subscriptions_main.text_7a310fd153')}{' '}
                <span className="font-semibold text-text-primary">{formatDate(subscription.nextBillingDate, locale)}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void toggleAutoRenew()}
            disabled={togglingAutoRenew}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border bg-input px-3 text-sm font-semibold hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:opacity-60 shrink-0"
            aria-label={t('subscriptions.admin_subscriptions_main.text_99209d6924')}
          >
            {togglingAutoRenew ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : subscription.autoRenew ? (
              <ToggleRight size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />
            ) : (
              <ToggleLeft size={18} strokeWidth={2} className="text-secondary" aria-hidden="true" />
            )}
            <span>
              {togglingAutoRenew
                ? t('subscriptions.admin_subscriptions_main.auto_3ed83e9c97')
                : subscription.autoRenew
                  ? t('subscriptions.admin_subscriptions_main.auto_on')
                  : t('subscriptions.admin_subscriptions_main.auto_off')}
            </span>
          </button>
        </section>
      )}
      {status === 'pending' && (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between motion-safe:animate-pulse"
        >
          <span className="sr-only">{t('subscriptions.AdminSubscriptionsError.loadingSubscription')}</span>
          <div className="flex items-center gap-4 min-w-0 flex-1" aria-hidden="true">
            <div className="h-11 w-11 rounded-xl bg-skeleton-base shrink-0" />
            <div className="space-y-2 flex-1 max-w-xs">
              <div className="h-3 w-24 rounded bg-skeleton-base" />
              <div className="h-6 w-40 rounded bg-skeleton-base" />
              <div className="h-4 w-56 rounded bg-skeleton-base" />
            </div>
          </div>
          <div className="h-11 w-24 rounded-lg bg-skeleton-base shrink-0" aria-hidden="true" />
        </div>
      )}
      {status === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-4 text-sm text-danger-text">
          <div className="min-w-0">
            <p>{t('subscriptions.AdminSubscriptionsError.subscriptionLoadFailed')}</p>
            {safeDetail ? <p className="mt-1 text-xs text-secondary">{safeDetail}</p> : null}
          </div>
          <button
            type="button"
            onClick={() => void retrySubscription()}
            className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('subscriptions.AdminSubscriptionsError.retry')}
          </button>
        </div>
      )}
      <AdminBillingSubscriptionsOverviewSectionErrorBoundary sectionName="kpis">
        <AdminSubscriptionsManagementKPIs logic={logic} />
      </AdminBillingSubscriptionsOverviewSectionErrorBoundary>
      <AdminBillingSubscriptionsOverviewToastViewport />
    </main>
  );
}

export default function AdminBillingSubscriptionsOverviewMain() {
  return (
    <AdminBillingLocalConfirmProvider>
      <AdminBillingSubscriptionsOverviewContent />
    </AdminBillingLocalConfirmProvider>
  );
}
