// RESPONSIBILITY: Renders a single affiliate payout ledger row with locale formatting, copyable IDs, and semantic status badge.
'use client';

import { CheckCircle2, Clock } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

import { SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/config/superadmin_affiliates_payout_history.url_config';
import {
  SUPERADMIN_AFFILIATE_PAYOUT_METHOD_CODES,
  SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';
import { SuperadminAffiliatesFormatCurrency } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/utils/SuperadminAffiliatesPayoutHistoryFormatCurrency';
import { formatDate } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/utils/SuperadminAffiliatesPayoutHistoryFormatters';

import type { AffiliatePayoutRecord } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history.types';

/**
 * @description Renders one payout ledger row on desktop and a stacked card below 768px.
 * @dependencies Consumes SuperadminAffiliatesFormatCurrency, formatDate, displayValue, and CopyButton.
 * @edge-case Uses danger-text on negative amounts and accessible icons alongside payout status labels.
 */
export default function SuperadminAffiliatesPayoutHistoryTableRow({ payout }: { payout: AffiliatePayoutRecord }) {
  const t = useTranslations('superadmin_affiliates');
  const locale = useLocale();

  return (
    <tr
      tabIndex={0}
      className="group motion-safe:transition-colors motion-safe:duration-base hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset"
      data-testid={`superadmin_affiliates-affiliates-payout-history-item-payout-id-2-${String(payout.id)}`}
    >
      <td
        className="md:sticky md:start-0 md:z-10 bg-card group-hover:bg-surface-hover group-focus-within:bg-surface-hover border-b md:border-e border-border p-4 text-sm text-text-secondary motion-safe:transition-colors motion-safe:duration-base"
        data-mobile-label={t('ui.date_ba31778')}
      >
        {formatDate(payout.paidAt, locale)}
      </td>

      <td className="border-b border-border p-4" data-mobile-label={t('ui.affiliate_774d70b')}>
        <div className="min-w-0">
          <Link
            href={`${SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES.AFFILIATES_MANAGEMENT}?search=${encodeURIComponent(payout.affiliateName)}`}
            className="font-medium text-primary-text hover:underline motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded block"
            title={t('ui.view_affiliate_details')}
          >
            {displayValue(payout.affiliateName)}
          </Link>
          <div className="flex items-center gap-1.5 mt-0.5 min-w-0" onClick={(e) => e.stopPropagation()}>
            <span className="text-xs text-text-secondary break-all">{displayValue(payout.affiliateId)}</span>
            <CopyButton
              value={payout.affiliateId}
              label={t('ui.a11y_copy_affiliate_id', { id: payout.affiliateId })}
            />
          </div>
        </div>
      </td>

      <td
        className={`border-b border-border p-4 font-medium tabular-nums ${
          payout.amount < 0 ? 'text-danger-text' : 'text-text-primary'
        }`}
        data-mobile-label={t('ui.amount_f1d432d')}
      >
        {SuperadminAffiliatesFormatCurrency(payout.amount, payout.currency || 'INR', locale)}
      </td>

      <td className="border-b border-border p-4 text-sm text-text-secondary" data-mobile-label={t('ui.method_dfe267c')}>
        {payout.method === SUPERADMIN_AFFILIATE_PAYOUT_METHOD_CODES.BANK_TRANSFER
          ? t('ui.bank_transfer_898f097')
          : t('ui.paypal')}
      </td>

      <td
        className="border-b border-border p-4 text-xs font-mono text-text-secondary"
        data-mobile-label={t('ui.ref_id_c0feb73')}
      >
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <span>{displayValue(payout.referenceId)}</span>
          {payout.referenceId && (
            <CopyButton
              value={payout.referenceId}
              label={t('ui.a11y_copy_reference_id', { id: payout.referenceId })}
            />
          )}
        </div>
      </td>

      <td className="border-b border-border p-4" data-mobile-label={t('ui.status_1b84b5c')}>
        {payout.status === SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES.COMPLETED ? (
          <span
            data-testid={`superadmin_affiliates-payout-status-completed-${payout.id}`}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text"
          >
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
            {t('ui.completed_75e218a')}
          </span>
        ) : (
          <span
            data-testid={`superadmin_affiliates-payout-status-pending-${payout.id}`}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-warning-bg px-2.5 py-1 text-xs font-semibold text-warning-text"
          >
            <Clock size={18} strokeWidth={2} aria-hidden="true" />
            {t('ui.pending_6d3d6c6')}
          </span>
        )}
      </td>
    </tr>
  );
}
