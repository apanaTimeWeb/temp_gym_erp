// RESPONSIBILITY: Accessible Admin modal for recording settled member payments with balanced double-entry ledger & tenant receipt prefix.
// DATA FLOW: PaymentsTable button -> AdminFinanceApi.fetchRecordOptions -> AdminFinanceApi.recordPayment -> invalidate payments + summary.
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AdminFinanceApi } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import {
  ADMIN_FINANCE_QUERY_KEYS,
  type AdminFinancePaymentsQueryTenantScope,
} from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsQueryKeys';
import { getSafeAdminFinancePaymentsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsSafeError';
import { toast } from '@/lib/toast';
import { usePermissions } from '@/lib/usePermissions';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const METHODS = ['UPI', 'CASH', 'CARD', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE_GATEWAY'] as const;

export default function AdminFinancePaymentsRecordModal({ open, onClose, onSuccess }: Props) {
  const t = useTranslations('admin_finance_payments.recordModal');
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminFinancePaymentsQueryTenantScope>(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }),
    [user?.tenantId, user?.id],
  );
  const [branchId, setBranchId] = useState('');
  const [memberId, setMemberId] = useState('');
  const [amountMajor, setAmountMajor] = useState('');
  const [method, setMethod] = useState<(typeof METHODS)[number]>('UPI');
  const [taxPct, setTaxPct] = useState('0');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<'branch' | 'amount' | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [pending, setPending] = useState(false);
  const intentKeysRef = useRef(new Map<string, string>());
  const amountRef = useRef<HTMLInputElement>(null);
  const branchRef = useRef<HTMLSelectElement>(null);
  const isDirty = Boolean(amountMajor.trim() || notes.trim() || taxPct !== '0');

  const optionsQuery = useQuery({
    queryKey: ADMIN_FINANCE_QUERY_KEYS.scopedKey(tenantScope, 'record-options'),
    enabled: open,
    queryFn: async () => {
      const res = await AdminFinanceApi.fetchRecordOptions();
      if (!res.success) throw new Error(t('optionsError'));
      return res.data;
    },
  });

  const requestClose = () => {
    if (pending) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    onClose();
  };

  // EFFECT: Close dialog on Escape (guarding unsaved edits) and warn on tab unload when dirty.
  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose, pending, isDirty, confirmDiscard]);

  if (!open) return null;

  const branches = optionsQuery.data?.branches ?? [];
  const members = optionsQuery.data?.members ?? [];
  const activeBranchId = branchId || branches[0]?.id || '';
  const filteredMembers = activeBranchId ? members.filter((m) => m.branchId === activeBranchId) : members;
  const activeMemberId = memberId || filteredMembers[0]?.id || '';

  const getIntentKey = (intentId: string): string => {
    const existing = intentKeysRef.current.get(intentId);
    if (existing) return existing;
    const next = crypto.randomUUID();
    intentKeysRef.current.set(intentId, next);
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amountMajor);
    if (!activeBranchId || !activeMemberId) {
      setInvalidField('branch');
      setError(t('selectRequired'));
      branchRef.current?.focus();
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setInvalidField('amount');
      setError(t('amountInvalid'));
      amountRef.current?.focus();
      return;
    }
    const taxNum = Number(taxPct);
    const taxRateBps = Number.isFinite(taxNum) ? Math.max(0, Math.min(10_000, Math.round(taxNum * 100))) : 0;
    const amountMinor = Math.round(amt * 100);
    const cleanNotes = notes.trim();
    const intentId = `record:${activeBranchId}:${activeMemberId}:${amountMinor}:${method}:${taxRateBps}:${cleanNotes}`;
    setInvalidField(null);
    setError('');
    setPending(true);
    try {
      const res = await AdminFinanceApi.recordPayment(
        {
          branchId: activeBranchId,
          memberId: activeMemberId,
          amountMinor,
          currency: 'INR',
          method,
          taxRateBps,
          ...(cleanNotes ? { notes: cleanNotes } : {}),
        },
        getIntentKey(intentId),
      );
      if (!res.success) {
        setError(getSafeAdminFinancePaymentsErrorMessage(res, t('submitError')));
        return;
      }
      intentKeysRef.current.delete(intentId);
      toast.success(t('recordedToast', { invoiceNumber: res.data.invoiceNumber, receiptNumber: res.data.receiptNumber }), { id: 'admin-record-payment-ok' });
      setAmountMajor('');
      setNotes('');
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
      aria-labelledby="admin-record-payment-title"
      data-testid="admin_finance-record-payment-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-floating shadow-dialog">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 id="admin-record-payment-title" className="text-base font-bold text-text-primary">
            {t('title')}
          </h3>
          <button
            type="button"
            onClick={requestClose}
            aria-label={t('closeAria')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(ev) => void handleSubmit(ev)} className="space-y-4 p-5">
          <div>
            <label htmlFor="rec-pay-branch" className="mb-1 block text-xs font-semibold text-secondary">{t('branch')}</label>
            <select
              ref={branchRef}
              id="rec-pay-branch"
              data-testid="admin_finance-record-branch"
              value={activeBranchId}
              aria-invalid={invalidField === 'branch'}
              aria-describedby={invalidField === 'branch' ? 'admin-record-payment-error' : undefined}
              onChange={(e) => { setBranchId(e.target.value); setMemberId(''); }}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rec-pay-member" className="mb-1 block text-xs font-semibold text-secondary">{t('member')}</label>
            <select
              id="rec-pay-member"
              data-testid="admin_finance-record-member"
              value={activeMemberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {filteredMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-pay-amount" className="mb-1 block text-xs font-semibold text-secondary">{t('amount')}</label>
              <input
                ref={amountRef}
                id="rec-pay-amount"
                data-testid="admin_finance-record-amount"
                type="number"
                step="0.01"
                min="1"
                value={amountMajor}
                aria-invalid={invalidField === 'amount'}
                aria-describedby={invalidField === 'amount' ? 'admin-record-payment-error' : undefined}
                onChange={(e) => setAmountMajor(e.target.value)}
                placeholder={t('amountPlaceholder')}
                className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <div>
              <label htmlFor="rec-pay-tax" className="mb-1 block text-xs font-semibold text-secondary">{t('gst')}</label>
              <input
                id="rec-pay-tax"
                data-testid="admin_finance-record-tax"
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={taxPct}
                onChange={(e) => setTaxPct(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </div>
          <div>
            <label htmlFor="rec-pay-method" className="mb-1 block text-xs font-semibold text-secondary">{t('method')}</label>
            <select
              id="rec-pay-method"
              data-testid="admin_finance-record-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as (typeof METHODS)[number])}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rec-pay-notes" className="mb-1 block text-xs font-semibold text-secondary">{t('notes')}</label>
            <input
              id="rec-pay-notes"
              data-testid="admin_finance-record-notes"
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('notesPlaceholder')}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          {error && <p id="admin-record-payment-error" role="alert" className="text-xs text-danger-text">{error}</p>}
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
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={pending || optionsQuery.isPending}
              data-testid="admin_finance-record-submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {pending && <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
