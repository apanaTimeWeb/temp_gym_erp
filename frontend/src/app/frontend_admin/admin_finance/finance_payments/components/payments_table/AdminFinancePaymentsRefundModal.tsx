// RESPONSIBILITY: Accessible Admin modal for full or partial member payment refund/reversal with double-entry ledger audit.
// DATA FLOW: PaymentsTable action -> POST /api/v1/admin/finance/payments/:id/refund -> refresh payments list.
'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { useLocale } from 'next-intl';
import { z } from 'zod';

import { AdminFinanceFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormatCurrency';
import { apiFetch } from '@/lib/api';
import { toast } from '@/lib/toast';

export interface RefundPaymentTarget {
  id: string;
  invoiceNo: string;
  amountMinor: number;
  currency: string;
}

interface Props {
  target: RefundPaymentTarget | null;
  onClose: () => void;
  onSuccess: () => void;
}

const refundResponseSchema = z.object({
  refundId: z.string(),
  paymentId: z.string(),
  reversalJournalId: z.string(),
  refundedAmountMinor: z.number().int().positive(),
  totalRefundedMinor: z.number().int().positive(),
  paymentStatus: z.string(),
  currency: z.string(),
  couponReversed: z.boolean(),
});

export default function AdminFinancePaymentsRefundModal({ target, onClose, onSuccess }: Props) {
  const locale = useLocale();
  const [partialMajor, setPartialMajor] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  if (!target) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      setError('Enter a refund reason (minimum 3 characters).');
      return;
    }
    let amountMinor: number | undefined;
    if (partialMajor.trim()) {
      const parsed = Number(partialMajor.trim());
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setError('Enter a valid positive refund amount.');
        return;
      }
      amountMinor = Math.round(parsed * 100);
      if (amountMinor > target.amountMinor) {
        setError('Refund amount exceeds original payment.');
        return;
      }
    }
    setError('');
    setPending(true);
    try {
      const res = await apiFetch(
        `/api/v1/admin/finance/payments/${encodeURIComponent(target.id)}/refund`,
        {
          method: 'POST',
          headers: { 'Idempotency-Key': crypto.randomUUID() },
          body: JSON.stringify({
            ...(amountMinor ? { amountMinor } : {}),
            reason: cleanReason,
          }),
          dataSchema: refundResponseSchema,
        },
      );
      if (!res.success) {
        setError(res.message || 'Unable to process refund.');
        return;
      }
      toast.success(res.message, { id: 'admin-finance-refund-ok' });
      setPartialMajor('');
      setReason('');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : 'Unable to process refund.');
    } finally {
      setPending(false);
    }
  };

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-refund-payment-title"
      data-testid="admin_finance-refund-payment-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-floating shadow-dialog">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 id="admin-refund-payment-title" className="text-base font-bold text-text-primary">
            Refund / Reverse Payment
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close refund dialog"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          <p className="text-sm text-text-secondary">
            Invoice <span className="font-mono font-semibold text-text-primary">{target.invoiceNo}</span> • Original:{' '}
            <span className="font-semibold text-text-primary">
              {AdminFinanceFormatCurrency(target.amountMinor, target.currency, locale)}
            </span>
          </p>
          <div>
            <label htmlFor="admin-refund-amount" className="mb-1.5 block text-sm font-medium text-text-primary">
              Refund Amount (Optional — blank for full)
            </label>
            <input
              id="admin-refund-amount"
              data-testid="admin_finance-refund-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Leave blank for full refund"
              value={partialMajor}
              onChange={(e) => setPartialMajor(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          <div>
            <label htmlFor="admin-refund-reason" className="mb-1.5 block text-sm font-medium text-text-primary">
              Reason
            </label>
            <textarea
              id="admin-refund-reason"
              data-testid="admin_finance-refund-reason"
              rows={3}
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter refund reason..."
              className="w-full rounded-xl border border-border-input bg-input px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {error && (
              <p role="alert" data-testid="admin_finance-refund-error" className="mt-1.5 text-xs text-danger-text">
                {error}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              data-testid="admin_finance-refund-confirm"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-on-danger hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {pending && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              Confirm Refund
            </button>
          </div>
        </form>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
