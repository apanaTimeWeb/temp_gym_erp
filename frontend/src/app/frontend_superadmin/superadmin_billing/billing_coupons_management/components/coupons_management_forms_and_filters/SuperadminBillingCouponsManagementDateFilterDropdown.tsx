// RESPONSIBILITY: Renders/orchestrates SuperadminBillingCouponsManagementDateFilterDropdown within its owning Superadmin feature module; no direct backend implementation.
'use client';
/**
 * RESPONSIBILITY: React component SuperadminBillingCouponsManagementDateFilterDropdown owned by the superadmin_coupons feature boundary.
 * INTENT: Keep this file’s presentation, logic, and state responsibility isolated from unrelated business modules.
 * STATE DEPENDENCIES: useCallback, useRouter, useSearchParams, usePathname
 * MODULE DEPENDENCIES: next/navigation, react, next-intl, @/components/ui/SearchableDropdown, @/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants, @/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementDateRangeUtils, @/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management_date_filter.types
 * EDGE CASES: Preserve implemented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 * REPAIR CONSTRAINT: Cross-feature business dependencies require explicit documentation; do not move business logic into global UI infrastructure.
 */
// RESPONSIBILITY: A unified Date Filter dropdown used across Superadmin pages (Dashboard, Analytics, Invoices, Coupons, Onboarding, Reports).
// It syncs the selected preset directly to the URL query parameters (range, startDate, endDate), allowing SSR/hooks to fetch data accordingly.


import { useCallback } from 'react';

import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { SUPERADMIN_BILLING_COUPONS_DATE_FILTER_OPTIONS, SUPERADMIN_COUPON_DEFAULT_DATE_RANGE } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';
import { SuperadminBillingCouponsDateRangeUtils } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementDateRangeUtils';

import type { SuperadminBillingCouponsDateFilterBoundary, SuperadminBillingCouponsDateRange } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management_date_filter.types';

/**
 * Responsibility: Renders the SuperadminBillingCouponsManagementDateFilterDropdown UI boundary for the owning Superadmin feature.
 * Dependencies: Receives typed feature data/actions from the owning module; contains no cross-feature business ownership.
 * Accessibility: Preserves semantic controls, keyboard access, and feature-defined test selectors.
 * Invariants: Visual styling consumes approved semantic tokens and the component remains below the documented size ceiling.
 */
export function SuperadminBillingCouponsManagementDateFilterDropdown() {
  const t = useTranslations('superadmin_coupons');
    const router = useRouter();
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const value = (searchParams.get('range') as SuperadminBillingCouponsDateRange) ?? SUPERADMIN_COUPON_DEFAULT_DATE_RANGE;
    const currentStartDate = searchParams.get('startDate') || '';
    const currentEndDate = searchParams.get('endDate') || '';
    const handleCustomDateChange = useCallback((type: SuperadminBillingCouponsDateFilterBoundary, val: string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('range', 'custom');
        params.set('page', '1');
        if (type === 'start') {
            if (val)
                params.set('startDate', val);
            else
                params.delete('startDate');
        }
        else {
            if (val)
                params.set('endDate', val);
            else
                params.delete('endDate');
        }
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, [router, searchParams, pathname]);
    const handlePresetChange = useCallback((preset: string) => {
        const { from, to } = SuperadminBillingCouponsDateRangeUtils(preset);
        const params = new URLSearchParams(searchParams.toString());
        params.set('range', preset);
        params.set('page', '1');
        if (preset !== 'custom' && preset !== 'monthly' && preset !== 'yearly') {
            params.set('startDate', from);
            params.set('endDate', to);
        } else if (preset !== 'custom') {
            params.delete('startDate');
            params.delete('endDate');
        }
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, [router, searchParams, pathname]);
    return (<div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:flex-wrap w-full sm:w-auto">
      <div className="w-full sm:w-48 bg-input border border-border rounded-lg shadow-card shrink-0">
        <SearchableDropdown data-testid="superadmin_coupons-superadmin-coupons-date-filter-dropdown-date-filter" options={SUPERADMIN_BILLING_COUPONS_DATE_FILTER_OPTIONS.map((option) => ({ label: t(option.labelKey), value: option.value }))} value={value} onChange={(val) => handlePresetChange(String(val))} className="bg-transparent border-transparent"/>
      </div>

      {value === 'custom' && (<div className="flex flex-wrap items-center gap-2 bg-input border border-border rounded-lg shadow-card px-3 py-2 w-full sm:w-auto">
          <label className="sr-only" htmlFor="superadmin-coupons-start-date">{t('ui.custom_start_date')}</label><input id="superadmin-coupons-start-date" aria-label={t('ui.custom_start_date')} type="date" value={currentStartDate} onChange={(e) => handleCustomDateChange('start', e.target.value)} className="bg-transparent text-sm text-text-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page custom-date-input min-h-11" data-testid="superadmin_coupons-superadmin-coupons-date-filter-dropdown-date-filter-dropdown-date"/>
          <span className="text-text-secondary text-sm font-medium">{t('ui.to_01b6e203')}</span>
          <label className="sr-only" htmlFor="superadmin-coupons-end-date">{t('ui.custom_end_date')}</label><input id="superadmin-coupons-end-date" aria-label={t('ui.custom_end_date')} type="date" value={currentEndDate} onChange={(e) => handleCustomDateChange('end', e.target.value)} className="bg-transparent text-sm text-text-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page custom-date-input min-h-11" data-testid="superadmin_coupons-superadmin-coupons-date-filter-dropdown-filter-dropdown-date-2"/>
        </div>)}
    </div>);
}

