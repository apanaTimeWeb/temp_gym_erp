// RESPONSIBILITY: Renders/orchestrates SuperadminBillingCouponsStatsBar within its owning Superadmin feature module; no direct backend implementation.
'use client';
import { Tag, CheckCircle2, Ticket } from 'lucide-react';
import { useLocale as useFormatterLocale } from 'next-intl';
import { useTranslations } from 'next-intl';

import { useDateRangeSuffix } from '@/hooks/useDateRangeSuffix';

import { SUPERADMIN_BILLING_COUPONS_KPI_TYPES } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementPresentationFormatters';

import type { SuperadminBillingCouponsStatsBarProps } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management_stats_bar.types';

export default function SuperadminBillingCouponsManagementStatsBar({ activeCoupons, totalRedeemed, totalCoupons, activeKpi, onKpiClick }: SuperadminBillingCouponsStatsBarProps) {
  const formatterLocale = useFormatterLocale();
  const t = useTranslations('superadmin_coupons');
  const dateSuffix = useDateRangeSuffix();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <button
        type="button"
        onClick={() => onKpiClick(SUPERADMIN_BILLING_COUPONS_KPI_TYPES[0])}
        aria-pressed={activeKpi === SUPERADMIN_BILLING_COUPONS_KPI_TYPES[0]}
        className={`bg-card border rounded-2xl p-5 min-h-11 text-start flex flex-col justify-center cursor-pointer motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 shadow-card ${activeKpi === SUPERADMIN_BILLING_COUPONS_KPI_TYPES[0] ? 'border-primary ring-2 ring-focus-ring' : 'border-border'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page`}
        data-testid="superadmin_coupons-superadmin-coupons-stats-bar-coupons-stats-bar-button"
      >
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">{t('ui.total_coupons_73002288')}{dateSuffix}</span>
          <div className="w-9 h-9 rounded-xl bg-info-bg border border-border flex items-center justify-center shrink-0" aria-hidden="true">
            <Ticket size={18} strokeWidth={2} className="text-info" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold text-text-primary tabular-nums">{formatNumber(totalCoupons, formatterLocale)}</div>
      </button>

      <button
        type="button"
        onClick={() => onKpiClick(activeKpi === SUPERADMIN_BILLING_COUPONS_KPI_TYPES[1] ? SUPERADMIN_BILLING_COUPONS_KPI_TYPES[0] : SUPERADMIN_BILLING_COUPONS_KPI_TYPES[1])}
        aria-pressed={activeKpi === SUPERADMIN_BILLING_COUPONS_KPI_TYPES[1]}
        className={`bg-card border rounded-2xl p-5 min-h-11 text-start flex flex-col justify-center cursor-pointer motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 shadow-card ${activeKpi === SUPERADMIN_BILLING_COUPONS_KPI_TYPES[1] ? 'border-primary ring-2 ring-focus-ring' : 'border-border'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page`}
        data-testid="superadmin_coupons-stats-bar-active-kpi"
      >
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">{t('ui.active_coupons_772fd036')}{dateSuffix}</span>
          <div className="w-9 h-9 rounded-xl bg-primary-subtle border border-border flex items-center justify-center shrink-0" aria-hidden="true">
            <CheckCircle2 size={18} strokeWidth={2} className="text-primary-text" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold text-text-primary tabular-nums">{formatNumber(activeCoupons, formatterLocale)}</div>
      </button>

      <button
        type="button"
        onClick={() => onKpiClick(activeKpi === SUPERADMIN_BILLING_COUPONS_KPI_TYPES[2] ? SUPERADMIN_BILLING_COUPONS_KPI_TYPES[0] : SUPERADMIN_BILLING_COUPONS_KPI_TYPES[2])}
        aria-pressed={activeKpi === SUPERADMIN_BILLING_COUPONS_KPI_TYPES[2]}
        className={`bg-card border rounded-2xl p-5 min-h-11 text-start flex flex-col justify-center cursor-pointer motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 shadow-card ${activeKpi === SUPERADMIN_BILLING_COUPONS_KPI_TYPES[2] ? 'border-primary ring-2 ring-focus-ring' : 'border-border'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page`}
        data-testid="superadmin_coupons-stats-bar-redeemed-kpi"
      >
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">{t('ui.total_redeemed_77063424')}{dateSuffix}</span>
          <div className="w-9 h-9 rounded-xl bg-success-bg border border-border flex items-center justify-center shrink-0" aria-hidden="true">
            <Tag size={18} strokeWidth={2} className="text-success-text" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold text-text-primary tabular-nums">{formatNumber(totalRedeemed, formatterLocale)}</div>
      </button>
    </div>
  );
}
