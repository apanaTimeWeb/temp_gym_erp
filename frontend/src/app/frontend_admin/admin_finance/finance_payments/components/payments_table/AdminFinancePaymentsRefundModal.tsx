// RESPONSIBILITY: Accessible Admin modal for full or partial member payment refund/reversal with double-entry ledger audit.
// DATA FLOW: PaymentsTable action -> AdminFinanceApi.refundPayment -> refresh payments list.
'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { AdminFinanceApi } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import { AdminFinanceFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormatCurrency';
import { getSafeAdminFinancePaymentsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsSafeError';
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

export default function AdminFinancePaymentsRefundModal({ target, onClose, onSuccess }: Props) {
  const locale = useLocale();
  const t = useTranslations('admin_finance_payments.refundModal');
  const [partialMajor, setPartialMajor] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<'amount' | 'reason' | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [pending, setPending] = useState(false);
  const intentKeysRef = useRef(new Map<string, string>());
  const amountRef = useRef<HTMLInputElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const isDirty = Boolean(partialMajor.trim() || reason.trim());

  const requestClose = () => {
    if (pending) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    onClose();
  };

  // EFFECT: Close refund dialog on Escape (guarding unsaved edits) and warn on tab unload when dirty.
  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pending) {
        if (isDirty && !confirmDiscard) setConfirmDiscard(true);
        else { setConfirmDiscard(false); onClose(); }
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [target, onClose, pending, isDirty, confirmDiscard]);

  if (!target) return null;

  const getIntentKey = (intentId: string): string => {
    const existing = intentKeysRef.current.get(intentId);
    if (existing) return existing;
    const next = crypto.randomUUID();
    intentKeysRef.current.set(intentId, next);
    return next;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      setInvalidField('reason');
      setError(t('reasonRequired'));
      reasonRef.current?.focus();
      return;
    }
    let amountMinor: number | undefined;
    if (partialMajor.trim()) {
      const parsed = Number(partialMajor.trim());
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setInvalidField('amount');
        setError(t('amountInvalid'));
        amountRef.current?.focus();
        return;
      }
      amountMinor = Math.round(parsed * 100);
      if (amountMinor > target.amountMinor) {
        setInvalidField('amount');
        setError(t('amountExceeds'));
        amountRef.current?.focus();
        return;
      }
    }
    const intentId = `refund:${target.id}:${amountMinor ?? 'full'}:${cleanReason}`;
    setInvalidField(null);
    setError('');
    setPending(true);
    try {
      const res = await AdminFinanceApi.refundPayment(
        target.id,
        {
          ...(amountMinor ? { amountMinor } : {}),
          reason: cleanReason,
        },
        getIntentKey(intentId),
      );
      if (!res.success) {
        setError(getSafeAdminFinancePaymentsErrorMessage(res, t('submitError')));
        return;
      }
      intentKeysRef.current.delete(intentId);
      toast.success(res.message, { id: 'admin-finance-refund-ok' });
      setPartialMajor('');
      setReason('');
      setConfirmDiscard(false);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(getSafeAdminFinancePaymentsErrorMessage(err, t('submitError')));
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
            {t('title')}
          </h3>
          <button
            type="button"
            onClick={requestClose}
            aria-label={t('closeAria')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          <p className="text-sm text-text-secondary">
            {t('invoice')} <span className="font-mono font-semibold text-text-primary">{target.invoiceNo}</span> • {t('original')}:{' '}
            <span className="font-semibold text-text-primary">
              {AdminFinanceFormatCurrency(target.amountMinor, target.currency, locale)}
            </span>
          </p>
          <div>
            <label htmlFor="admin-refund-amount" className="mb-1.5 block text-sm font-medium text-text-primary">
              {t('amount')}
            </label>
            <input
              ref={amountRef}
              id="admin-refund-amount"
              data-testid="admin_finance-refund-amount"
              type="number"
              step="0.01"
              min="0.01"
              aria-invalid={invalidField === 'amount'}
              aria-describedby={invalidField === 'amount' ? 'admin-refund-error' : undefined}
              placeholder={t('amountPlaceholder')}
              value={partialMajor}
              onChange={(e) => setPartialMajor(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          <div>
            <label htmlFor="admin-refund-reason" className="mb-1.5 block text-sm font-medium text-text-primary">
              {t('reason')}
            </label>
            <textarea
              ref={reasonRef}
              id="admin-refund-reason"
              data-testid="admin_finance-refund-reason"
              rows={3}
              maxLength={300}
              aria-invalid={invalidField === 'reason'}
              aria-describedby={invalidField === 'reason' ? 'admin-refund-error' : undefined}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('reasonPlaceholder')}
              className="w-full rounded-xl border border-border-input bg-input px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {error && (
              <p id="admin-refund-error" role="alert" data-testid="admin_finance-refund-error" className="mt-1.5 text-xs text-danger-text">
                {error}
              </p>
            )}
          </div>
          {confirmDiscard && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning bg-warning-bg px-3 py-2 text-xs text-warning-text">
              <span>{t('discardPrompt')}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDiscard(false)} className="min-h-11 px-2 font-semibold underline">{t('keepEditing')}</button>
                <button type="button" onClick={() => { setConfirmDiscard(false); onClose(); }} className="min-h-11 px-2 font-bold text-danger-text underline">{t('discard')}</button>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={requestClose}
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={pending}
              data-testid="admin_finance-refund-confirm"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-on-danger hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {pending && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
              {t('confirm')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
