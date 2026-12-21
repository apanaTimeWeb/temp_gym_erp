"use client";
// RESPONSIBILITY: Renders the empty or filtered-empty state for the Coupons table with Clear Filters recovery and Create CTA.
// DATA FLOW: Zustand filter state -> AdminBillingCouponsManagementEmptyState -> reset filters or open create modal.

import { useTranslations } from 'next-intl';
import { Tag, RotateCcw } from 'lucide-react';
import { EMPTY_COUPON_FORM } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementConstants';
import { useAdminCouponsStore } from '@/app/frontend_admin/admin_billing/billing_coupons_management/state/useAdminBillingCouponsManagementStore';

export default function AdminBillingCouponsManagementEmptyState() {
  const t = useTranslations();
  const { search, statusFilter, dateRange, setSearch, setStatusFilter, setDateRange, setCurrentPage, setEditId, setForm, setShowModal } = useAdminCouponsStore();
  const hasFilters = search.trim() !== '' || statusFilter !== 'all' || dateRange !== 'all_time';

  const openAdd = () => {
    setEditId(null);
    setForm(EMPTY_COUPON_FORM);
    setShowModal(true);
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setDateRange('all_time');
    setCurrentPage(1);
  };

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 px-4" data-testid="admin_coupons-empty-state">
      <div className="w-16 h-16 rounded-2xl bg-primary-subtle flex items-center justify-center">
        <Tag size={18} className="text-primary-text" strokeWidth={2} aria-hidden="true" />
      </div>
      <div className="text-center max-w-sm">
        <p className="text-base font-semibold text-text-primary">
          {hasFilters ? t('coupons.admin_coupons_empty_state.filteredTitle') : t('coupons.admin_coupons_empty_state.text_6511a4c55d')}
        </p>
        <p className="text-sm text-secondary mt-1">
          {hasFilters ? t('coupons.admin_coupons_empty_state.filteredDescription') : t('coupons.admin_coupons_empty_state.text_0c9ea45172')}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-card border border-border text-text-primary rounded-lg text-sm font-medium hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95"
            data-testid="admin_coupons-clear-filters"
          >
            <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
            {t('coupons.admin_coupons_empty_state.clearFilters')}
          </button>
        )}
        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95"
          data-testid="admin_coupons-admin_coupons-empty-state-state"
        >
          {t('coupons.admin_coupons_empty_state.text_ef780dfea9')}
        </button>
      </div>
    </div>
  );
}
