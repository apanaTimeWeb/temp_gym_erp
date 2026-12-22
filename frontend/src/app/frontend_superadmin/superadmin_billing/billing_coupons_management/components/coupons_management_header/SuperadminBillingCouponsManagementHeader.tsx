// RESPONSIBILITY: Renders/orchestrates SuperadminBillingCouponsHeader within its owning Superadmin feature module; no direct backend implementation.
'use client';
import { Tag, Plus, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { SuperadminBillingCouponsManagementDateFilterDropdown } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/components/coupons_management_forms_and_filters/SuperadminBillingCouponsManagementDateFilterDropdown';
import { SUPERADMIN_COUPON_STATUS_OPTIONS, SUPERADMIN_COUPON_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';

import type { SuperadminBillingCouponsHeaderProps } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management_header.types';

export default function SuperadminBillingCouponsManagementHeader({ searchQuery, onSearchChange, onCreateClick, statusFilter, onStatusFilterChange }: SuperadminBillingCouponsHeaderProps) {
  const t = useTranslations('superadmin_coupons');
  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card flex flex-col gap-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary flex items-center gap-2.5">
            <span className="p-2 rounded-xl border border-border bg-primary-subtle text-primary-text shrink-0" aria-hidden="true">
              <Tag size={18} strokeWidth={2} />
            </span>
            <span className="truncate">{t('ui.promotional_coupons_80d2b09d')}</span>
          </h1>
          <p className="text-sm text-text-secondary mt-1">{t('ui.manage_global_discount_codes_for_new_saas_su_d04eb68a')}</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full lg:w-auto">
          <SuperadminBillingCouponsManagementDateFilterDropdown />
          <div className="relative w-full sm:w-56">
            <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              aria-label={t('ui.search_coupons_773b1b58')}
              placeholder={t('ui.search_coupons_773b1b58')}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="ps-10 pe-4 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus motion-safe:transition-colors w-full min-h-11"
              data-testid="superadmin_coupons-superadmin-coupons-header-superadmin-coupons-header-text"
            />
          </div>
          {onStatusFilterChange && (
            <div className="w-full sm:w-44 bg-input rounded-xl">
              <SearchableDropdown
                data-testid="superadmin_coupons-superadmin-coupons-header-status-filter"
                options={SUPERADMIN_COUPON_STATUS_OPTIONS.map((option) => ({ label: t(option.labelKey), value: option.value }))}
                value={statusFilter || SUPERADMIN_COUPON_STATUS_CODES.ALL}
                onChange={(val) => onStatusFilterChange(String(val))}
                className="bg-transparent border-border"
              />
            </div>
          )}
          <button
            type="button"
            onClick={onCreateClick}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-semibold rounded-xl shadow-card motion-safe:transition-all motion-safe:active:scale-95 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 w-full sm:w-auto cursor-pointer"
            data-testid="superadmin_coupons-superadmin-coupons-header-coupons-header-create-coupon"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('ui.create_coupon_90e43665')}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
