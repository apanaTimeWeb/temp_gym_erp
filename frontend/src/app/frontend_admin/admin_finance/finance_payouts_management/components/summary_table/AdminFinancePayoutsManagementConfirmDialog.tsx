// RESPONSIBILITY: Accessible module-local confirmation dialog for payout settle/reject actions (Rule 21).
// DATA FLOW: pendingDecision state -> AdminFinancePayoutsManagementConfirmDialog -> confirm callback or cancel.
'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinancePayoutsManagementConfirmDialogProps {
  readonly action: 'settle' | 'reject' | null;
  readonly busy: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export default function AdminFinancePayoutsManagementConfirmDialog({
  action,
  busy,
  onCancel,
  onConfirm,
}: AdminFinancePayoutsManagementConfirmDialogProps) {
  const t = useTranslations('admin_finance_payouts_management.summaryTable');

  // EFFECT: Close confirmation dialog on Escape when not submitting.
  useEffect(() => {
    if (!action) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [action, busy, onCancel]);

  if (!action) return null;

  const isSettle = action === 'settle';
  const dialog = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payout-confirm-title"
      data-testid="payout-confirm-dialog"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-floating shadow-dialog">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 id="payout-confirm-title" className="text-base font-bold text-text-primary">
            {isSettle ? t('confirmSettleTitle') : t('confirmRejectTitle')}
          </h3>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label={t('cancel')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-4 p-5">
          <p className="text-sm text-secondary">
            {isSettle ? t('confirmSettleBody') : t('confirmRejectBody')}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              data-testid="payout-confirm-cancel"
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              data-testid="payout-confirm-submit"
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                isSettle ? 'bg-success text-on-primary' : 'bg-danger text-on-danger'
              }`}
            >
              {busy && <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
              {isSettle ? t('settle') : t('reject')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog;
}
