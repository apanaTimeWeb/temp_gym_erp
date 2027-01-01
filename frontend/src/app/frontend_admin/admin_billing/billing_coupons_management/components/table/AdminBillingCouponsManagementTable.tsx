"use client";
// RESPONSIBILITY: Renders the coupons data table with edit, delete, and toggle actions.
// DATA FLOW: feature data/state and user input → AdminBillingCouponsManagementTable → accessible UI/events routed to owning hooks

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { format, isValid, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';
import { Edit2, Trash2, ToggleLeft, ToggleRight, Copy } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import { ADMIN_COUPONS_ROUTES } from '@/app/frontend_admin/admin_billing/billing_coupons_management/config/admin_billing_coupons_management.url_config';
import AdminNavigationLayoutProgressBar from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/progress_bar/AdminBillingCouponsManagementProgressBar';
import { AdminCouponsFormatCurrency } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementFormatCurrency';
import { useAdminCouponsLogic } from '@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementLogic';
import AdminCouponsEmptyState from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/empty_state/AdminBillingCouponsManagementEmptyState';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/AdminBillingCouponsManagementPagination';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/AdminBillingCouponsManagementTableSkeleton';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/feedback/AdminBillingCouponsManagementToastService';
import type { Coupon } from '@/app/frontend_admin/admin_billing/billing_coupons_management/types/AdminBillingCouponsManagementTypes';
import { COUPON_STATUS, COUPON_STATUS_STYLES, COUPON_STATUS_LABEL_KEYS, COUPON_TABLE_HEADER_KEYS, COUPONS_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementConstants';

const TABLE_COLUMN_COUNT = 7;

export default function AdminBillingCouponsManagementTable() {
  const t = useTranslations();
  const locale = useLocale();
  const todayLocalKey = format(new Date(), 'yyyy-MM-dd');
  const { coupons, status, retry, openEdit, deleteCoupon, toggleCoupon, currentPage, setCurrentPage, totalPages, totalItems } = useAdminCouponsLogic();

  if (status === 'pending') return <AdminNavigationLayoutTableSkeleton rows={6} cols={TABLE_COLUMN_COUNT} />;
  if (status === 'error') {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-4 text-sm text-danger-text">
        <span>{t('coupons.admin_coupons_table.loadError')}</span>
        <button
          type="button"
          onClick={() => void retry()}
          className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="coupons-management-coupons-management-table-retry"
        >
          {t('coupons.admin_coupons_table.retry')}
        </button>
      </div>
    );
  }

  if (coupons.length === 0) return <AdminCouponsEmptyState />;

  const handleCopy = async (code: string) => {
    if (!navigator.clipboard?.writeText) {
      adminToast.error(t('coupons.admin_coupons_table.copyUnavailable'), 'admin-coupons-copy-unavailable');
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      adminToast.success(t('coupons.admin_coupons_table.copySuccess'), 'admin-coupons-copy-success');
    } catch {
      adminToast.error(t('coupons.admin_coupons_table.copyFailed'), 'admin-coupons-copy-failed');
    }
  };

  const formatDate = (value: string) => {
    const parsed = parseISO(value);
    return isValid(parsed) ? format(parsed, 'PP', { locale: locale.toLowerCase().startsWith('hi') ? hi : enUS }) : displayValue(value);
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="max-h-160 overflow-auto">
        <table data-admin-responsive-table className="w-full text-start border-collapse text-xs sm:text-sm max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
          <thead className="sticky top-0 z-10 bg-floating border-b border-border">
            <tr className="bg-floating">
              {COUPON_TABLE_HEADER_KEYS.map((key, index) => {
                const isFirst = index === 0;
                return (
                  <th
                    key={key}
                    scope="col"
                    className={`px-5 py-3 text-start text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                      isFirst ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                    }`}
                  >
                    {t(key)}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {coupons.map((coupon: Coupon, rowIndex) => {
              const isExpiredOrEnded = coupon.status === COUPON_STATUS.EXPIRED || coupon.validUntil < todayLocalKey;
              return (
                <tr
                  key={coupon.id}
                  className="hover:bg-surface-hover motion-safe:transition-colors group motion-safe:duration-base"
                  data-testid={`admin_coupons-admin_coupons-table-row-${rowIndex}`}
                >
                  <td className="max-md:static sticky start-0 bg-card group-hover:bg-surface-hover md:border-e md:border-border px-5 py-4">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(coupon)}
                          disabled={isExpiredOrEnded}
                          aria-label={t('admin_coupons_table.auto_editCoupon', { code: coupon.code })}
                          className="font-mono text-sm font-bold text-primary-text bg-primary-subtle px-2.5 py-1 rounded min-h-11 underline-offset-2 hover:underline disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                          data-testid={`admin_coupons-admin_coupons-table-edit-code-${rowIndex}`}
                        >
                          {coupon.code}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); void handleCopy(coupon.code); }}
                          className="min-h-11 min-w-11 inline-flex items-center justify-center opacity-100 text-secondary hover:text-primary-text motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page rounded-lg"
                          aria-label={t('coupons.admin_coupons_table.text_45312a0aa0')}
                          data-testid={`admin_coupons-admin_coupons-table-click-2-map54-${rowIndex}-2`}
                        >
                          <Copy size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-xs text-secondary truncate max-w-48">{displayValue(coupon.description)}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm font-semibold text-text-primary whitespace-nowrap tabular-nums">
                    <div className="min-w-0">
                      <div>
                        {coupon.type === 'percentage'
                          ? `${coupon.value}% ${t('coupons.AdminCouponsCatalog.off')}`
                          : `${AdminCouponsFormatCurrency(coupon.value, locale, coupon.currency)} ${t('coupons.AdminCouponsCatalog.off')}`}
                      </div>
                      {coupon.minOrderAmount > 0 && (
                        <p className="text-xs text-secondary font-normal tabular-nums">
                          {t('coupons.admin_coupons_table.text_21be6e4ee3')} {AdminCouponsFormatCurrency(coupon.minOrderAmount, locale, coupon.currency)}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-text-primary">
                    <div className="flex flex-wrap gap-1">
                      {coupon.assignedGymNames.length === 0 ? '—' : coupon.assignedGymNames.map((gymName, gIdx) => (
                        <span key={`${coupon.id}-${gymName}-${gIdx}`}>
                          {coupon.assignedGyms.includes('all') || gymName === 'All Gyms' ? (
                            gymName
                          ) : (
                            <Link
                              href={ADMIN_COUPONS_ROUTES.gymDirectorySearch(gymName)}
                              className="inline-flex items-center min-h-11 hover:underline text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                              title={t('coupons.admin_coupons_table.viewGymInDirectory', { gymName })}
                            >
                              {gymName}
                            </Link>
                          )}
                          {gIdx < coupon.assignedGymNames.length - 1 ? ', ' : ''}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="min-w-0 space-y-1">
                      {coupon.usageLimit ? (
                        <>
                          <div className="text-sm text-text-primary tabular-nums">{coupon.usedCount} / {coupon.usageLimit} {t('coupons.admin_coupons_table.text_02c0e4a1da')}</div>
                          <div className="w-20">
                            <AdminNavigationLayoutProgressBar
                              value={coupon.usageLimit > 0 ? (coupon.usedCount / coupon.usageLimit) * 100 : 0}
                              label={t('admin_coupons_table.auto_couponUsage', { code: coupon.code })}
                            />
                          </div>
                        </>
                      ) : (
                        <div className="text-sm text-text-primary tabular-nums">{coupon.usedCount} {t('coupons.admin_coupons_table.text_11f5c0dfb7')}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-text-primary whitespace-nowrap">{formatDate(coupon.validUntil)}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${COUPON_STATUS_STYLES[coupon.status] ?? 'bg-input text-secondary border border-border'}`}
                      data-testid={`coupons-management-coupons-management-table-status-badge-${coupon.id}`}
                    >
                      {t(COUPON_STATUS_LABEL_KEYS[coupon.status] as string)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1 opacity-100 motion-safe:transition-opacity motion-safe:duration-base">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); toggleCoupon(coupon.id); }}
                        disabled={isExpiredOrEnded}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg hover:bg-input text-secondary hover:text-primary-text disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all ease-in-out motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                        aria-label={coupon.status === COUPON_STATUS.ACTIVE ? t('coupons.admin_coupons_table.auto_de2ee1a936') : t('coupons.admin_coupons_table.auto_d4b4f4c7e6')}
                        data-testid={`admin_coupons-admin_coupons-table-click-3-map54-${rowIndex}-3`}
                      >
                        {coupon.status === COUPON_STATUS.ACTIVE ? <ToggleRight size={18} className="text-success-text" strokeWidth={2} aria-hidden="true" /> : <ToggleLeft size={18} strokeWidth={2} aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openEdit(coupon); }}
                        disabled={isExpiredOrEnded}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg hover:bg-input text-secondary hover:text-primary-text disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all ease-in-out motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                        aria-label={t('coupons.admin_coupons_table.text_cc2be0893e')}
                        data-testid={`admin_coupons-admin_coupons-table-click-4-map54-${rowIndex}-4`}
                      >
                        <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); deleteCoupon(coupon.id); }}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg hover:bg-danger-bg text-secondary hover:text-danger-text motion-safe:transition-all ease-in-out motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                        aria-label={t('coupons.admin_coupons_table.text_408815991b')}
                        data-testid={`admin_coupons-admin_coupons-table-click-5-map54-${rowIndex}-5`}
                      >
                        <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border">
        <AdminNavigationLayoutPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={COUPONS_ITEMS_PER_PAGE}
        />
      </div>
    </div>
  );
}
