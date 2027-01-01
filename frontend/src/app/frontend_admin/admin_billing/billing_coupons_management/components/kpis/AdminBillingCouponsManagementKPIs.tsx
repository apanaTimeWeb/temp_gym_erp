"use client";
// RESPONSIBILITY: Renders the 4 interactive KPI cards for the Coupons module — total, active, redeemed, revenue lost. Derived from live coupon data.
// DATA FLOW: feature data/state and user input → AdminBillingCouponsManagementKPIs → accessible UI/events routed to owning hooks

import { useLocale, useTranslations } from 'next-intl';
import { Tag, CheckCircle, BarChart2, TrendingDown } from 'lucide-react';
import { AdminCouponsFormatCurrency } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementFormatCurrency';
import { formatNumber } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementFormatters';
import AdminNavigationLayoutStatCard from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/AdminBillingCouponsManagementStatCard';
import { useAdminCouponsLogic } from '@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementLogic';
import { COUPON_STATUS } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementConstants';

/**
 * AdminBillingCouponsManagementKPIs renders the admin coupons KPIs grid with interactive table filters.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default function AdminBillingCouponsManagementKPIs() {
  const t = useTranslations();
  const locale = useLocale();
  const { kpis, kpiStatus, retryKpis, statusFilter, setStatusFilter, setDateRange } = useAdminCouponsLogic();
  const totalCoupons = kpis?.totalCoupons ?? '—';
  const activeCoupons = kpis?.activeCoupons ?? '—';
  const totalRedeemed = kpis?.totalRedeemed ?? null;
  const revenueLost = kpis?.revenueLost ?? null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="admin_coupons-admincouponskpis-summary">
      <button
        type="button"
        aria-pressed={statusFilter === 'all'}
        aria-label={t('coupons.admin_coupons_kpis.filterAll')}
        onClick={() => setStatusFilter('all')}
        className="w-full h-full min-w-0 min-h-11 rounded-2xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        data-testid="coupons-management-coupons-management-kp-is-filter-all"
      >
        <AdminNavigationLayoutStatCard
          title={t('coupons.admin_coupons_kpis.text_7d485b4ab7')}
          value={totalCoupons}
          icon={Tag}
          iconBg="bg-primary-subtle"
          iconColor="text-primary-text"
          testId="admin_coupons-admincouponskpis-kpi-1"
        />
      </button>
      <button
        type="button"
        aria-pressed={statusFilter === COUPON_STATUS.ACTIVE}
        aria-label={t('coupons.admin_coupons_kpis.filterActive')}
        onClick={() => setStatusFilter(statusFilter === COUPON_STATUS.ACTIVE ? 'all' : COUPON_STATUS.ACTIVE)}
        className="w-full h-full min-w-0 min-h-11 rounded-2xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        data-testid="coupons-management-coupons-management-kp-is-admin-coupons-kpis-filter-active"
      >
        <AdminNavigationLayoutStatCard
          title={t('coupons.admin_coupons_kpis.text_9ca2d93313')}
          value={activeCoupons}
          change={t('coupons.admin_coupons_kpis.auto_currentlyLive')}
          changeType="neutral"
          icon={CheckCircle}
          iconBg="bg-success-bg"
          iconColor="text-success-text"
          testId="admin_coupons-admincouponskpis-kpi-2"
        />
      </button>
      <button
        type="button"
        aria-label={t('coupons.admin_coupons_kpis.filterAllTime')}
        onClick={() => { setStatusFilter('all'); setDateRange('all_time'); }}
        className="w-full h-full min-w-0 min-h-11 rounded-2xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        data-testid="coupons-management-coupons-management-kp-is-filter-redeemed"
      >
        <AdminNavigationLayoutStatCard
          title={t('coupons.admin_coupons_kpis.text_fb84cffc14')}
          value={totalRedeemed === null ? '—' : formatNumber(totalRedeemed, locale)}
          change={t('coupons.admin_coupons_kpis.auto_allTime')}
          changeType="neutral"
          icon={BarChart2}
          iconBg="bg-info-bg"
          iconColor="text-info-text"
          testId="admin_coupons-admincouponskpis-kpi-3"
        />
      </button>
      <button
        type="button"
        aria-label={t('coupons.admin_coupons_kpis.filterThisMonth')}
        onClick={() => { setStatusFilter(COUPON_STATUS.ACTIVE); setDateRange('this_month'); }}
        className="w-full h-full min-w-0 min-h-11 rounded-2xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        data-testid="coupons-management-coupons-management-kp-is-filter-revenue"
      >
        <AdminNavigationLayoutStatCard
          title={t('coupons.admin_coupons_kpis.text_38070154ce')}
          value={revenueLost === null ? '—' : AdminCouponsFormatCurrency(revenueLost, locale, kpis?.currency)}
          change={kpis?.hasMixedCurrencies ? t('coupons.admin_coupons_kpis.mixedCurrenciesNote', { currency: kpis.currency ?? 'INR' }) : t('coupons.admin_coupons_kpis.auto_toDiscounts')}
          changeType="down"
          icon={TrendingDown}
          iconBg="bg-danger-bg"
          iconColor="text-danger-text"
          testId="admin_coupons-admincouponskpis-kpi-4"
        />
      </button>
      {kpiStatus === 'error' && (
        <div role="alert" className="sm:col-span-2 xl:col-span-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <span>{t('coupons.admin_coupons_kpis.loadError')}</span>
          <button
            type="button"
            onClick={() => void retryKpis()}
            className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="coupons-management-coupons-management-kp-is-retry-kpis"
          >
            {t('coupons.admin_coupons_kpis.retry')}
          </button>
        </div>
      )}
    </div>
  );
}
