"use client";
// RESPONSIBILITY: Renders the branch/gym assignment selector and live branch fetch state inside AdminBillingCouponsManagementModal.
// DATA FLOW: modal form props → AdminBillingCouponsManagementModalGymSelector → toggleGym / retryBranchOptions handlers.

import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { COUPON_ALL_GYMS_OPTION } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementConstants';
import type { CouponBranchReference } from '@/app/frontend_admin/admin_billing/billing_coupons_management/types/AdminBillingCouponsManagementTypes';

interface AdminBillingCouponsManagementModalGymSelectorProps {
  selectedGyms: string[];
  toggleGym: (value: string) => void;
  branchOptions: CouponBranchReference[];
  branchOptionsStatus?: 'pending' | 'error' | 'success';
  retryBranchOptions?: () => unknown;
  errorMessage?: string;
}

export default function AdminBillingCouponsManagementModalGymSelector({
  selectedGyms,
  toggleGym,
  branchOptions,
  branchOptionsStatus,
  retryBranchOptions,
  errorMessage,
}: AdminBillingCouponsManagementModalGymSelectorProps) {
  const t = useTranslations();
  const isAllSelected = selectedGyms.includes(COUPON_ALL_GYMS_OPTION.value);

  return (
    <fieldset aria-describedby={errorMessage ? 'admin-coupon-assigned-gyms-error' : undefined} className="min-w-0">
      <legend className="block text-sm font-medium text-secondary mb-2">
        {t('coupons.admin_coupons_modal.text_85d7edabb6')} <span className="text-danger-text">*</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={isAllSelected}
          onClick={() => toggleGym(COUPON_ALL_GYMS_OPTION.value)}
          className={`motion-safe:duration-base ease-in-out min-h-11 min-w-11 motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page px-3 py-1.5 rounded-lg text-sm font-medium border motion-safe:transition-all ${isAllSelected ? 'bg-primary-subtle text-primary-text border-focus' : 'bg-input text-secondary border-border hover:border-focus'}`}
          data-testid="admin_coupons-admin_coupons-modal-click-3-map90-0-1"
        >
          {t(COUPON_ALL_GYMS_OPTION.labelKey)}
        </button>
        {branchOptions.map((branch, branchIdx) => {
          const isSelected = selectedGyms.includes(branch.id);
          return (
            <button
              key={branch.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => toggleGym(branch.id)}
              className={`motion-safe:duration-base ease-in-out min-h-11 min-w-11 motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page px-3 py-1.5 rounded-lg text-sm font-medium border motion-safe:transition-all ${isSelected ? 'bg-primary-subtle text-primary-text border-focus' : 'bg-input text-secondary border-border hover:border-focus'}`}
              data-testid={`admin_coupons-admin_coupons-modal-click-3-map90-${branchIdx + 1}-1`}
            >
              {branch.name}
            </button>
          );
        })}
      </div>
      {branchOptionsStatus === 'pending' && (
        <p className="text-xs text-secondary mt-2 flex items-center gap-1.5">
          <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
          {t('coupons.admin_coupons_modal.branchLoading')}
        </p>
      )}
      {branchOptionsStatus === 'error' && (
        <div role="alert" className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-danger-bg px-3 py-2 text-xs text-danger-text">
          <span>{t('coupons.admin_coupons_modal.branchLoadError')}</span>
          {retryBranchOptions && (
            <button
              type="button"
              onClick={() => void retryBranchOptions()}
              className="min-h-11 px-2.5 rounded border border-border bg-card text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('coupons.admin_coupons_modal.branchRetry')}
            </button>
          )}
        </div>
      )}
      {errorMessage && <p id="admin-coupon-assigned-gyms-error" role="alert" className="text-xs text-danger-text mt-1">{errorMessage}</p>}
    </fieldset>
  );
}
