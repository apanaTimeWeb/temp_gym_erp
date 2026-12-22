// RESPONSIBILITY: Renders/orchestrates SuperadminBillingCouponsTableRow within its owning Superadmin feature module; no direct backend implementation.
'use client';


import { Trash2, RefreshCw, MessageCircle, Edit2, ToggleLeft, ToggleRight, History } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import { displayValue } from '@/lib/display_value';

import SuperadminBillingCouponsStatusBadge from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/components/coupons_management_status_badge/SuperadminBillingCouponsManagementStatusBadge';
import { SUPERADMIN_COUPON_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';
import { formatSuperadminBillingCouponsDisplayDate } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementDateUtils';
import {
  dispatchOpenCouponHistoryEvent,
  formatSuperadminCouponDiscount,
  getSuperadminCouponToggleClass,
  shareSuperadminCouponWhatsApp,
} from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementRowActions';

import type { SuperadminBillingCouponsTableRowProps } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management_table_row.types';

/** @description Renders one coupon row with navigation-safe inline actions. @dependencies Receives one feature-owned coupon record and mutation callbacks. @edge-case Edit/delete/toggle actions stop row propagation so row navigation is not triggered accidentally. */
export default function SuperadminBillingCouponsManagementTableRow({ coupon, onToggleStatus, onEdit, onDelete, onRestore }: SuperadminBillingCouponsTableRowProps) {
  const t = useTranslations('superadmin_coupons');
  const locale = useLocale();
  const cpn = coupon;
  const { confirm } = useConfirm();
  const isToggleDisabled = cpn.status === SUPERADMIN_COUPON_STATUS_CODES.EXPIRED || cpn.status === SUPERADMIN_COUPON_STATUS_CODES.DEPLETED;
  const toggleLabel = cpn.status === SUPERADMIN_COUPON_STATUS_CODES.ACTIVE ? t('ui.deactivate_coupon_2e7b1c3d') : t('ui.activate_coupon_4d9a2f1b');

  return (
    <tr
      tabIndex={0}
      aria-label={t('ui.edit_coupon_aria', { code: cpn.code })}
      className={`hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset ${cpn.isDeleted ? 'opacity-50 grayscale' : ''}`}
      onClick={() => { if (!cpn.isDeleted) onEdit(cpn); }}
      onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (!cpn.isDeleted && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onEdit(cpn); } }}
      data-testid={`superadmin_coupons-table-row-${cpn.id}`}
    >
      <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover border-b border-e border-border px-6 py-4 whitespace-nowrap text-sm font-bold text-text-primary tracking-wide motion-safe:transition-colors">
        <div className="flex items-center gap-2">
          <span>{displayValue(cpn.code)}</span>
          <CopyButton value={cpn.code} label={t('ui.copy_coupon_code', { code: cpn.code })} />
          {cpn.isDeleted && <span className="ms-2 text-xs bg-danger-bg text-danger-text px-2 py-0.5 rounded-full">{t('ui.deleted_63c2867f')}</span>}
        </div>
      </td>
      <td className="border-b border-border px-6 py-4 whitespace-nowrap text-sm text-text-secondary">
        <span className="font-semibold text-success-text">{formatSuperadminCouponDiscount(cpn, locale, t)}</span>
      </td>
      <td className="border-b border-border px-6 py-4 whitespace-nowrap text-sm text-text-secondary tabular-nums">{cpn.currentUses} {t('ui.text_6666cd76')}{cpn.maxUses}</td>
      <td className="border-b border-border px-6 py-4 whitespace-nowrap"><SuperadminBillingCouponsStatusBadge status={coupon.status}/></td>
      <td className="border-b border-border px-6 py-4 whitespace-nowrap text-sm text-text-secondary">{formatSuperadminBillingCouponsDisplayDate(cpn.expiryDate, locale)}</td>
      <td className="border-b border-border px-6 py-4 whitespace-nowrap text-end">
        <div className="flex items-center justify-end gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 motion-safe:transition-opacity">
        {cpn.isDeleted ? (<button type="button" title={t('ui.restore_coupon_01ab5a58')} aria-label={t('ui.restore_coupon_01ab5a58')} onClick={(e) => { e.stopPropagation(); onRestore(cpn.id); }} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-success-text motion-safe:transition-colors p-1.5 bg-input hover:bg-success-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="superadmin_coupons-superadmin-coupons-table-row-table-row-restore-coupon">
            <RefreshCw size={18} strokeWidth={2}/>
          </button>) : (<>
            <button type="button" title={t('ui.share_coupon_7875bd43')} aria-label={t('ui.share_coupon_7875bd43')} onClick={(e) => { e.stopPropagation(); shareSuperadminCouponWhatsApp(cpn, locale, t); }} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-success-text motion-safe:transition-colors p-1.5 bg-input hover:bg-success-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="superadmin_coupons-superadmin-coupons-table-row-table-row-share-coupon">
              <MessageCircle size={18} strokeWidth={2}/>
            </button>
            <button type="button" title={toggleLabel} aria-label={toggleLabel} onClick={(e) => { e.stopPropagation(); onToggleStatus(cpn.id, cpn.status); }} disabled={isToggleDisabled} className={`inline-flex min-h-11 min-w-11 items-center justify-center p-1.5 rounded-md border border-border motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out ${getSuperadminCouponToggleClass(cpn.status)} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page`} data-testid="superadmin_coupons-superadmin-coupons-table-row-coupons-table-row-button">
              {cpn.status === SUPERADMIN_COUPON_STATUS_CODES.ACTIVE ? <ToggleRight size={18} strokeWidth={2}/> : <ToggleLeft size={18} strokeWidth={2}/>}
            </button>
            <button type="button" title={t('ui.edit_coupon_5a092977')} aria-label={t('ui.edit_coupon_5a092977')} onClick={(e) => { e.stopPropagation(); onEdit(cpn); }} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-primary-text motion-safe:transition-colors p-1.5 bg-input hover:bg-surface-hover rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="superadmin_coupons-superadmin-coupons-table-row-table-row-edit-coupon">
              <Edit2 size={18} strokeWidth={2}/>
            </button>
            <button type="button" title={t('ui.view_history_db9c40b5')} aria-label={t('ui.view_history_db9c40b5')} onClick={(e) => {
                e.stopPropagation();
                dispatchOpenCouponHistoryEvent(cpn);
            }} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-info motion-safe:transition-colors p-1.5 bg-input hover:bg-info-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="superadmin_coupons-superadmin-coupons-table-row-table-row-view-history">
              <History size={18} strokeWidth={2}/>
            </button>
            <button type="button" title={t('ui.delete_coupon_7f246b13')} aria-label={t('ui.delete_coupon_7f246b13')} onClick={async (e) => {
                e.stopPropagation();
                const ok = await confirm({
                    title: t('ui.confirm_delete_coupon_title_repair'),
                    message: t('ui.confirm_delete_coupon_message_repair', { code: cpn.code }),
                    type: 'danger',
                    confirmText: t('ui.delete_action_repair')
                });
                if (ok) {
                    onDelete(cpn.id);
                }
            }} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-danger-text motion-safe:transition-colors p-1.5 bg-input hover:bg-danger-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="superadmin_coupons-superadmin-coupons-table-row-table-row-delete-coupon">
              <Trash2 size={18} strokeWidth={2}/>
            </button>
          </>)}
        </div>
      </td>
    </tr>
  );
}

