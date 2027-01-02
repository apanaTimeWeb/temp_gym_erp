// RESPONSIBILITY: Renders status-gated payout row actions matching backend SETTLEABLE/REJECTABLE enums.
// DATA FLOW: payout id/status -> AdminFinancePayoutsManagementRowActions -> localized settle/reject triggers.
'use client';

import { Check, Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { PAYOUT_STATUS_VALUES } from '@/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementConstants';

interface AdminFinancePayoutsManagementRowActionsProps {
  readonly payoutId: string | undefined;
  readonly status: string;
  readonly busy: boolean;
  readonly onDecide: (payoutId: string, action: 'settle' | 'reject') => void;
}

export default function AdminFinancePayoutsManagementRowActions({
  payoutId,
  status,
  busy,
  onDecide,
}: AdminFinancePayoutsManagementRowActionsProps) {
  const t = useTranslations('admin_finance_payouts_management.summaryTable');
  const canSettle = Boolean(payoutId && (status === PAYOUT_STATUS_VALUES.PENDING || status === PAYOUT_STATUS_VALUES.PROCESSING));
  // Backend strictly rejects in-flight PROCESSING payouts with 409; only PENDING is rejectable.
  const canReject = Boolean(payoutId && status === PAYOUT_STATUS_VALUES.PENDING);

  if (!canSettle && !canReject) {
    return <span className="text-xs text-secondary">—</span>;
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      {canSettle && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onDecide(payoutId!, 'settle')}
          data-testid={`payout-settle-${payoutId}`}
          aria-label={t('settleAria')}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-success px-3 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {busy ? (
            <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
          ) : (
            <Check size={16} strokeWidth={2} aria-hidden="true" />
          )}
          {t('settle')}
        </button>
      )}
      {canReject && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onDecide(payoutId!, 'reject')}
          data-testid={`payout-reject-${payoutId}`}
          aria-label={t('rejectAria')}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
          {t('reject')}
        </button>
      )}
    </div>
  );
}
