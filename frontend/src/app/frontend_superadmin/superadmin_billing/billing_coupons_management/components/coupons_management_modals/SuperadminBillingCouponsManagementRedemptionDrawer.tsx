// RESPONSIBILITY: Renders/orchestrates SuperadminBillingCouponsRedemptionDrawer within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders and composes SuperadminBillingCouponsRedemptionDrawer for the owning feature module; business logic and API transport remain in module-owned hooks/services.


import { useEffect, useRef } from 'react';

import { History, Loader2, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';

import SuperadminBillingCouponsStatusBadge from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/components/coupons_management_status_badge/SuperadminBillingCouponsManagementStatusBadge';
import { SUPERADMIN_BILLING_COUPONS_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/config/superadmin_billing_coupons_management.url_config';
import { SUPERADMIN_COUPON_DEFAULT_CURRENCY } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';
import { useSuperadminBillingCouponsManagementCouponRedemptions } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementCouponRedemptions';
import { useSuperadminBillingCouponsManagementDialogFocus } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementDialogFocus';
import { formatSuperadminBillingCouponsDisplayDate } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementDateUtils';
import { SuperadminBillingCouponsFormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementFormatCurrency';
import { displayValue } from '@/lib/display_value';

import type { SuperadminBillingCouponsRedemptionDrawerProps } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management_redemption_drawer.types';

/**
 * @description Owns the SuperadminBillingCouponsRedemptionDrawer responsibility within the superadmin_role feature boundary.
 * @dependencies Delegates domain behavior to the feature-local dependencies imported by this file.
 * @state Keeps server state in TanStack Query and module UI state in the owning feature state layer where applicable.
 * @edge-cases Preserves documented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 */
export default function SuperadminBillingCouponsManagementRedemptionDrawer({ coupon, isOpen, onClose }: SuperadminBillingCouponsRedemptionDrawerProps) {
  const t = useTranslations('superadmin_coupons');
  const locale = useLocale();

  const drawerRef = useRef<HTMLDivElement>(null);
  useSuperadminBillingCouponsManagementDialogFocus(isOpen, drawerRef, onClose);
  const query = useSuperadminBillingCouponsManagementCouponRedemptions(coupon?.id ?? null);
  // EFFECT: lock page scrolling while the drawer is open; useEffect dependency [isOpen] controls the lifecycle and cleanup restores the prior browser state.
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [isOpen]);
  if (!isOpen || !coupon) return null;
  const redemptions = query.data?.data ?? [];
  const redemptionCurrencies = Array.from(
    new Set(
      redemptions.map((redemption) =>
        (redemption.currency || coupon.currency || SUPERADMIN_COUPON_DEFAULT_CURRENCY).toUpperCase(),
      ),
    ),
  );
  const hasMixedCurrencies = redemptionCurrencies.length > 1;
  const totalCurrency = redemptionCurrencies[0] || coupon.currency || SUPERADMIN_COUPON_DEFAULT_CURRENCY;
  const totalDiscount = redemptions.reduce((sum, redemption) => sum + redemption.discountApplied, 0);

  const renderRedemptionsContent = () => {
    if (query.isPending) {
      return (
        <div className="flex min-h-48 items-center justify-center gap-2 text-text-secondary" aria-busy="true" data-testid="superadmin_coupons-redemption-drawer-loading-state">
          <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
          <span>{t('ui.loading_redemptions_b65cc1b0')}</span>
        </div>
      );
    }
    if (query.isError) {
      return (
        <div role="alert" className="rounded-lg border border-danger bg-danger-bg p-4 text-sm text-danger-text" data-testid="superadmin_coupons-redemption-drawer-error-state">
          <span>{t('ui.unable_to_load_redemption_history_4bca1761')}</span>
          <button type="button" onClick={() => void query.refetch()} className="ms-2 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11" data-testid="superadmin_coupons-superadmin-coupons-redemption-drawer-coupons-redemption-drawer-retry">
            {t('ui.retry_6327b4e5')}
          </button>
        </div>
      );
    }
    if (redemptions.length === 0) {
      return (
        <div className="rounded-lg border border-border bg-input p-8 text-center">
          <History size={18} strokeWidth={2} className="mx-auto mb-3 text-text-secondary" aria-hidden="true" />
          <p className="font-medium text-text-primary">{t('ui.no_redemptions_yet_465fe9ce')}</p>
          <p className="mt-1 text-sm text-text-secondary">{t('ui.this_coupon_has_not_been_used_by_a_gym_c8e776d1')}</p>
        </div>
      );
    }
    return (
      <div className="space-y-3">
        {redemptions.map((redemption) => (
          <div key={redemption.id} className="rounded-lg border border-border bg-card p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link
                  href={`${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_ROUTES.CROSS_LINK_GYMS_DIRECTORY}?search=${encodeURIComponent(redemption.tenantName)}`}
                  className="font-medium text-primary-text hover:underline hover:text-primary-hover motion-safe:transition-colors"
                  title={t('ui.view_gym_directory', { name: redemption.tenantName })}
                >
                  {displayValue(redemption.tenantName)}
                </Link>
                <p className="mt-1 text-xs text-text-secondary">
                  <Link
                    href={`${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_ROUTES.CROSS_LINK_BILLING_PLANS}?search=${encodeURIComponent(redemption.planName)}`}
                    className="hover:underline hover:text-primary-text motion-safe:transition-colors"
                    title={t('ui.view_plan', { name: redemption.planName })}
                  >
                    {displayValue(redemption.planName)}
                  </Link>
                </p>
              </div>
              <p className="font-semibold text-success-text tabular-nums">
                {SuperadminBillingCouponsFormatCurrency(redemption.discountApplied, redemption.currency || SUPERADMIN_COUPON_DEFAULT_CURRENCY, locale)}
              </p>
            </div>
            <time className="mt-3 block text-xs text-text-secondary">
              {t('ui.redeemed_d182bd3c')}{' '}
              {formatSuperadminBillingCouponsDisplayDate(redemption.redeemedAt, locale)}
            </time>
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in" onClick={onClose} aria-hidden="true" data-testid="superadmin_coupons-superadmincouponsredemptiondrawer-interaction-layer-1" />
      <div ref={drawerRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('ui.redemption_history_aria', { code: coupon.code })} className="fixed end-0 top-0 z-40 flex h-full w-full max-w-md flex-col border-s border-border bg-overlay shadow-popover" data-testid="superadmin_coupons-redemption-drawer-dialog">
        <div className="flex shrink-0 items-center justify-between border-b border-border p-6">
          <div>
            <div className="mb-1 flex items-center gap-3"><h2 className="text-xl font-bold text-text-primary">{t('ui.redemption_history_b5003d96')}</h2><SuperadminBillingCouponsStatusBadge status={coupon.status} /></div>
            <p className="text-sm font-mono text-text-primary">{displayValue(coupon.code)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t('ui.close_redemption_history_4e217641')} className="min-h-11 min-w-11 rounded-lg p-2 text-text-secondary hover:bg-input hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="superadmin_coupons-superadmin-coupons-redemption-drawer-drawer-close-redemption-history"><X size={18} strokeWidth={2}/></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-input p-3"><p className="text-xs text-text-secondary">{t('ui.redemptions_a1be0b61')}</p><p className="mt-1 text-lg font-bold text-text-primary tabular-nums">{redemptions.length}</p></div>
            <div className="rounded-lg border border-border bg-input p-3"><p className="text-xs text-text-secondary">{t('ui.discount_applied_d89d5239')}</p><p className="mt-1 text-lg font-bold text-text-primary tabular-nums">{hasMixedCurrencies ? displayValue(null) : SuperadminBillingCouponsFormatCurrency(totalDiscount, totalCurrency, locale)}</p></div>
          </div>
          {renderRedemptionsContent()}
        </div>
      </div>
    </>
  );
}

