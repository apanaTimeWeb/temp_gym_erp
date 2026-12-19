// RESPONSIBILITY: Renders responsive <768px mobile card list for paginated coupons with accessible actions.
'use client';

import { Edit2, History, MessageCircle, RefreshCw, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import { displayValue } from '@/lib/display_value';

import SuperadminBillingCouponsEmptyState from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/components/coupons_management_empty_state/SuperadminBillingCouponsManagementEmptyState';
import SuperadminBillingCouponsStatusBadge from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/components/coupons_management_status_badge/SuperadminBillingCouponsManagementStatusBadge';
import { SUPERADMIN_COUPON_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';
import { formatSuperadminBillingCouponsDisplayDate } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementDateUtils';
import {
  dispatchOpenCouponHistoryEvent,
  formatSuperadminCouponDiscount,
  getSuperadminCouponToggleClass,
  shareSuperadminCouponWhatsApp,
} from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementRowActions';

import type { Coupon, CouponStatus } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management.types';

interface MobileCardListProps {
  coupons: readonly Coupon[];
  onToggleStatus: (id: string, currentStatus: CouponStatus) => void;
  onEdit: (coupon: Coupon) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onCreateClick: () => void;
}

/** Mobile (<768px) card-stack view preventing horizontal table overflow on small viewports. */
export default function SuperadminBillingCouponsManagementMobileCardList({
  coupons,
  onToggleStatus,
  onEdit,
  onDelete,
  onRestore,
  onCreateClick,
}: MobileCardListProps) {
  const t = useTranslations('superadmin_coupons');
  const locale = useLocale();
  const { confirm } = useConfirm();

  if (coupons.length === 0) {
    return <SuperadminBillingCouponsEmptyState onCreateClick={onCreateClick} />;
  }

  return (
    <div className="divide-y divide-border" data-testid="superadmin_coupons-mobile-card-list">
      {coupons.map((cpn) => {
        const isToggleDisabled = cpn.status === SUPERADMIN_COUPON_STATUS_CODES.EXPIRED || cpn.status === SUPERADMIN_COUPON_STATUS_CODES.DEPLETED;
        const toggleLabel = cpn.status === SUPERADMIN_COUPON_STATUS_CODES.ACTIVE
          ? t('ui.deactivate_coupon_2e7b1c3d')
          : t('ui.activate_coupon_4d9a2f1b');

        return (
          <article key={cpn.id} className={`p-4 space-y-3 bg-card ${cpn.isDeleted ? 'opacity-50 grayscale' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-text-primary font-mono break-all">{displayValue(cpn.code)}</span>
                <CopyButton value={cpn.code} label={t('ui.copy_coupon_code', { code: cpn.code })} />
                {cpn.isDeleted && (
                  <span className="text-xs bg-danger-bg text-danger-text px-2 py-0.5 rounded-full">{t('ui.deleted_63c2867f')}</span>
                )}
              </div>
              <SuperadminBillingCouponsStatusBadge status={cpn.status} />
            </div>

            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-text-secondary">{t('ui.discount_104d9898')}</dt>
                <dd className="font-semibold text-success-text">{formatSuperadminCouponDiscount(cpn, locale, t)}</dd>
              </div>
              <div>
                <dt className="text-text-secondary">{t('ui.usage_c6451870')}</dt>
                <dd className="text-text-primary tabular-nums">{cpn.currentUses} {t('ui.text_6666cd76')}{cpn.maxUses}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-text-secondary">{t('ui.expiry_date_5abc7a3a')}</dt>
                <dd className="text-text-primary">{formatSuperadminBillingCouponsDisplayDate(cpn.expiryDate, locale)}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {cpn.isDeleted ? (
                <button type="button" title={t('ui.restore_coupon_01ab5a58')} aria-label={t('ui.restore_coupon_01ab5a58')} onClick={() => onRestore(cpn.id)} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-success-text motion-safe:transition-colors p-2 bg-input hover:bg-success-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                  <RefreshCw size={18} strokeWidth={2} />
                </button>
              ) : (
                <>
                  <button type="button" title={t('ui.share_coupon_7875bd43')} aria-label={t('ui.share_coupon_7875bd43')} onClick={() => shareSuperadminCouponWhatsApp(cpn, locale, t)} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-success-text motion-safe:transition-colors p-2 bg-input hover:bg-success-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                    <MessageCircle size={18} strokeWidth={2} />
                  </button>
                  <button type="button" title={toggleLabel} aria-label={toggleLabel} onClick={() => onToggleStatus(cpn.id, cpn.status)} disabled={isToggleDisabled} className={`inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-md border border-border motion-safe:transition-colors ${getSuperadminCouponToggleClass(cpn.status)} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}>
                    {cpn.status === SUPERADMIN_COUPON_STATUS_CODES.ACTIVE ? <ToggleRight size={18} strokeWidth={2} /> : <ToggleLeft size={18} strokeWidth={2} />}
                  </button>
                  <button type="button" title={t('ui.edit_coupon_5a092977')} aria-label={t('ui.edit_coupon_5a092977')} onClick={() => onEdit(cpn)} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-primary-text motion-safe:transition-colors p-2 bg-input hover:bg-surface-hover rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                    <Edit2 size={18} strokeWidth={2} />
                  </button>
                  <button type="button" title={t('ui.view_history_db9c40b5')} aria-label={t('ui.view_history_db9c40b5')} onClick={() => dispatchOpenCouponHistoryEvent(cpn)} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-info motion-safe:transition-colors p-2 bg-input hover:bg-info-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                    <History size={18} strokeWidth={2} />
                  </button>
                  <button type="button" title={t('ui.delete_coupon_7f246b13')} aria-label={t('ui.delete_coupon_7f246b13')} onClick={async () => { const ok = await confirm({ title: t('ui.confirm_delete_coupon_title_repair'), message: t('ui.confirm_delete_coupon_message_repair', { code: cpn.code }), type: 'danger', confirmText: t('ui.delete_action_repair') }); if (ok) onDelete(cpn.id); }} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-danger-text motion-safe:transition-colors p-2 bg-input hover:bg-danger-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                    <Trash2 size={18} strokeWidth={2} />
                  </button>
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
