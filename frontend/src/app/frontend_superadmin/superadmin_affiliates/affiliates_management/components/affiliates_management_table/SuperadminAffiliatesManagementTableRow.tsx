// RESPONSIBILITY: Renders a single Affiliates table row with accessible keyboard activation, email masking, and action isolation.
'use client';

import { Banknote, Check, History, Pencil, Power, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

import CopyButton from '@/components/ui/CopyButton';
import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import Tooltip from '@/components/ui/Tooltip';

import SuperadminAffiliatesAffiliateStatusBadge from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_status_badge/SuperadminAffiliatesManagementAffiliateStatusBadge';
import { SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/config/superadmin_affiliates_management.url_config';
import { SUPERADMIN_AFFILIATE_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';
import { SuperadminAffiliatesFormatCurrency } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementFormatCurrency';
import {
  formatNumber,
  formatPercent1dp,
  superadminAffiliatesMaskEmail,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementFormatters';

import type { SuperadminAffiliatesTableRowProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_table_row.types';

/**
 * @description Renders one affiliate record row with masked PII, locale-formatted metrics, and isolated row actions.
 * @dependencies Consumes table callbacks, SuperadminAffiliatesFormatCurrency, superadminAffiliatesMaskEmail, and useConfirm.
 * @edge-case Stops event propagation on nested buttons/links so row Enter/click triggers edit safely.
 */
export default function SuperadminAffiliatesManagementTableRow({
  affiliate: aff,
  onToggleStatus,
  onEdit,
  onDelete,
  onPayCommission,
}: SuperadminAffiliatesTableRowProps) {
  const t = useTranslations('superadmin_affiliates');
  const locale = useLocale();
  const { confirm } = useConfirm();

  const iconButtonBase =
    'min-w-11 min-h-11 inline-flex items-center justify-center p-1.5 text-text-secondary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 rounded-md cursor-pointer';

  const isActive = aff.status === SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE;

  return (
    <tr
      tabIndex={0}
      aria-label={t('ui.a11y_edit_affiliate', { name: aff.name })}
      data-testid={`superadmin_affiliates-table-row-${aff.id}-edit`}
      className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset"
      onClick={() => onEdit(aff)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onEdit(aff);
        }
      }}
    >
      <td
        className="md:sticky md:start-0 md:z-10 bg-card group-hover:bg-surface-hover border-b md:border-e border-border px-6 py-4 whitespace-nowrap motion-safe:transition-colors motion-safe:duration-base"
        data-mobile-label={t('ui.partner_name_d78e689')}
      >
        <div className="flex flex-col min-w-0">
          <Tooltip content={aff.name}>
            <span className="text-sm font-medium text-text-primary truncate">{aff.name}</span>
          </Tooltip>
          <Tooltip content={superadminAffiliatesMaskEmail(aff.email)}>
            <span className="text-xs text-text-secondary truncate">{superadminAffiliatesMaskEmail(aff.email)}</span>
          </Tooltip>
        </div>
      </td>

      <td className="border-b border-border px-6 py-4 whitespace-nowrap text-sm" data-mobile-label={t('ui.referral_code_aaebd49')}>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <span className="px-2 py-1 bg-floating rounded text-text-secondary font-mono">{aff.referralCode}</span>
          <CopyButton
            value={aff.referralCode}
            label={t('ui.a11y_copy_referral_code', { code: aff.referralCode })}
          />
        </div>
      </td>

      <td
        className="border-b border-border px-6 py-4 whitespace-nowrap text-sm font-semibold text-text-primary"
        data-mobile-label={t('ui.referral_count_63d1eb0')}
      >
        {formatNumber(aff.referralCount ?? aff.totalReferred)} {t('ui.superadmin_gyms_f12fa9a')}
      </td>

      <td
        className="border-b border-border px-6 py-4 whitespace-nowrap text-sm font-medium text-text-primary"
        data-mobile-label={t('ui.join_rate_026e96a')}
      >
        {formatPercent1dp(aff.conversionRate)}
      </td>

      <td
        className={`border-b border-border px-6 py-4 whitespace-nowrap text-sm font-medium ${
          aff.commissionEarned < 0 ? 'text-danger-text' : 'text-success-text'
        }`}
        data-mobile-label={t('ui.commission_earned_d380da6')}
      >
        {SuperadminAffiliatesFormatCurrency(aff.commissionEarned, aff.currency || 'INR', locale)}
        {aff.pendingPayout ? (
          <span className="ms-2 text-xs text-warning-text">
            {t('ui.text_84c40473')}
            {SuperadminAffiliatesFormatCurrency(aff.pendingPayout, aff.currency || 'INR', locale)}{' '}
            {t('ui.pending_07d235c')}
          </span>
        ) : null}
      </td>

      <td className="border-b border-border px-6 py-4 whitespace-nowrap" data-mobile-label={t('ui.status_1b84b5c')}>
        <SuperadminAffiliatesAffiliateStatusBadge status={aff.status} />
      </td>

      <td className="border-b border-border px-6 py-4 whitespace-nowrap text-end text-sm" data-mobile-label={t('ui.actions_56ec880')}>
        <div className="inline-flex flex-nowrap items-center justify-end gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 motion-safe:transition-opacity motion-safe:duration-base">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleStatus(aff.id, aff.status);
            }}
            className={`${iconButtonBase} hover:text-primary-text`}
            title={isActive ? t('ui.suspend_affiliate_action') : t('ui.activate_affiliate_action')}
            aria-label={isActive ? t('ui.a11y_suspend_affiliate', { name: aff.name }) : t('ui.a11y_activate_affiliate', { name: aff.name })}
            data-testid="superadmin_affiliates-superadmin-affiliates-table-row-affiliates-affiliates-table-action1"
          >
            {isActive ? (
              <Power size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Check size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </button>

          {onPayCommission && (aff.pendingPayout ?? 0) > 0 && (
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                let ok = false;
                try {
                  ok = await confirm({
                    title: t('ui.confirm_pay_commission_title'),
                    message: t('ui.confirm_pay_commission_message', {
                      amount: SuperadminAffiliatesFormatCurrency(aff.pendingPayout || 0, aff.currency || 'INR', locale),
                      name: aff.name,
                    }),
                    type: 'warning',
                    confirmText: t('ui.pay_now_action'),
                  });
                } catch {
                  return;
                }
                if (ok) onPayCommission(aff);
              }}
              className={`${iconButtonBase} hover:text-success-text`}
              title={t('ui.pay_commission_060eaae')}
              aria-label={t('ui.a11y_pay_commission', { name: aff.name })}
              data-testid="superadmin_affiliates-superadmin-affiliates-table-row-affiliates-affiliates-table-control"
            >
              <Banknote size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}

          <Link
            href={`${SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES.PAYOUT_HISTORY}?search=${encodeURIComponent(aff.name)}`}
            onClick={(e) => e.stopPropagation()}
            className={`${iconButtonBase} hover:text-primary-text`}
            title={t('ui.view_payout_history')}
            aria-label={t('ui.a11y_view_payout_history', { name: aff.name })}
          >
            <History size={18} strokeWidth={2} aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(aff);
            }}
            className={`${iconButtonBase} hover:text-info-text`}
            title={t('ui.edit_affiliate_9d2f00b')}
            aria-label={t('ui.a11y_edit', { name: aff.name })}
            data-testid="superadmin_affiliates-superadmin-affiliates-table-row-affiliates-affiliates-table-edit"
          >
            <Pencil size={18} strokeWidth={2} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(aff.id);
            }}
            className={`${iconButtonBase} hover:text-danger-text`}
            title={t('ui.delete_affiliate_34eb6d1')}
            aria-label={t('ui.a11y_delete', { name: aff.name })}
            data-testid="superadmin_affiliates-superadmin-affiliates-table-row-affiliates-affiliates-table-delete"
          >
            <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </td>
    </tr>
  );
}
