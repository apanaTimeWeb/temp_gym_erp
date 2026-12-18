"use client";
// RESPONSIBILITY: Renders the search + status filter toolbar for the Coupons module.
// DATA FLOW: feature data/state and user input → AdminBillingCouponsManagementToolbar → accessible UI/events routed to owning hooks

import { useTranslations } from 'next-intl';
import { Search, Plus } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAdminCouponsStore } from '@/app/frontend_admin/admin_billing/billing_coupons_management/state/useAdminBillingCouponsManagementStore';
import { useAdminCouponsLogic } from '@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementLogic';
import { COUPON_DATE_RANGE_OPTIONS, COUPON_STATUS_OPTIONS } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementConstants';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/searchable_dropdown/AdminBillingCouponsManagementSearchableDropdown';

/**
 * AdminBillingCouponsManagementToolbar renders the admin coupons toolbar UI surface.
 */
export default function AdminBillingCouponsManagementToolbar() {
  const t = useTranslations();
  const { search, statusFilter, setStatusFilter, setSearch, dateRange, setDateRange, setCurrentPage } = useAdminCouponsStore();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';
  const updateDate = (key: 'startDate' | 'endDate', value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.set('dateRange', 'custom');
    params.delete('page');
    setCurrentPage(1);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };
  const changeDateRange = (value: string) => {
    setDateRange(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value !== 'custom') {
      params.delete('startDate');
      params.delete('endDate');
    } else {
      params.set('dateRange', 'custom');
    }
    params.delete('page');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    setCurrentPage(1);
  };
  const { openAdd } = useAdminCouponsLogic();

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
      <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
        <div className="relative w-full sm:w-auto">
          <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center">
            <Search size={18} className="text-secondary" strokeWidth={2} aria-hidden="true" />
          </span>
          <input
            type="text"
            placeholder={t('coupons.admin_coupons_toolbar.text_9932ce7a96')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="ps-9 pe-4 py-2 bg-input border border-border-input rounded-lg text-sm text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-full sm:w-64 motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11"
            aria-label={t('coupons.admin_coupons_toolbar.text_eabec7e58d')}
            data-testid="admin_coupons-admin_coupons-toolbar-control"
          />
        </div>
        <div className="w-full sm:w-44">
          <AdminNavigationLayoutSearchableDropdown
            options={COUPON_STATUS_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
            value={statusFilter}
            onChange={(v) => setStatusFilter(String(v))}
            placeholder={t('coupons.admin_coupons_toolbar.text_6b308de777')}
            testId="admin_coupons-admin_coupons-toolbar-change"
          />
        </div>
        <div className="w-full sm:w-44">
          <AdminNavigationLayoutSearchableDropdown
            options={COUPON_DATE_RANGE_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
            value={dateRange}
            onChange={(v) => changeDateRange(String(v))}
            testId="admin_coupons-admin_coupons-toolbar-change-2"
          />
        </div>
        {dateRange === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full" aria-label={t('coupons.admin_coupons_toolbar.customRangeLabel')}>
            <div className="space-y-1">
              <label htmlFor="admin-coupons-start-date" className="block text-xs text-secondary">{t('coupons.admin_coupons_toolbar.customStartDate')}</label>
              <input
                id="admin-coupons-start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => updateDate('startDate', event.target.value)}
                className="w-full min-h-11 rounded-lg border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="coupons-management-coupons-management-toolbar-admin-coupons-start-date"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-coupons-end-date" className="block text-xs text-secondary">{t('coupons.admin_coupons_toolbar.customEndDate')}</label>
              <input
                id="admin-coupons-end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => updateDate('endDate', event.target.value)}
                className="w-full min-h-11 rounded-lg border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="coupons-management-coupons-management-toolbar-admin-coupons-end-date"
              />
            </div>
            {(!startDate || !endDate || startDate > endDate) && (
              <p role="status" className="text-xs text-secondary sm:col-span-2" data-testid="coupons-management-coupons-management-toolbar-status-region">
                {t('coupons.admin_coupons_toolbar.customRangeHelp')}
              </p>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={openAdd}
        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:bg-primary-hover motion-safe:transition-all motion-safe:active:scale-95 whitespace-nowrap motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out min-h-11 min-w-11 shrink-0"
        data-testid="admin_coupons-admin_coupons-toolbar-click"
      >
        <Plus size={18} strokeWidth={2} aria-hidden="true" />
        {t('coupons.admin_coupons_toolbar.text_521f58fd09')}
      </button>
    </div>
  );
}
