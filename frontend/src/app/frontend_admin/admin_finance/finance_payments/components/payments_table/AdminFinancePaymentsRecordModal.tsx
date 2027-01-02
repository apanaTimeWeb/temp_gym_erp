// RESPONSIBILITY: Accessible Admin modal for recording settled member payments with balanced double-entry ledger & tenant receipt prefix.
// DATA FLOW: PaymentsTable button -> GET /api/v1/admin/finance/payments/options -> POST /api/v1/admin/finance/payments -> invalidate payments + summary.
'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { z } from 'zod';

import { apiFetch } from '@/lib/api';
import { toast } from '@/lib/toast';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const optionsSchema = z.object({
  branches: z.array(z.object({ id: z.string(), name: z.string() })),
  members: z.array(z.object({ id: z.string(), name: z.string(), branchId: z.string() })),
});

const recordPaymentSchema = z.object({
  paymentId: z.string(),
  invoiceNumber: z.string(),
  receiptNumber: z.string(),
  journalId: z.string(),
  amountMinor: z.number().int().positive(),
  gstAmountMinor: z.number().int().nonnegative(),
  currency: z.string(),
  status: z.string(),
});

const METHODS = ['UPI', 'CASH', 'CARD', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE_GATEWAY'] as const;

export default function AdminFinancePaymentsRecordModal({ open, onClose, onSuccess }: Props) {
  const [branchId, setBranchId] = useState('');
  const [memberId, setMemberId] = useState('');
  const [amountMajor, setAmountMajor] = useState('');
  const [method, setMethod] = useState<(typeof METHODS)[number]>('UPI');
  const [taxPct, setTaxPct] = useState('0');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const optionsQuery = useQuery({
    queryKey: ['admin_finance', 'payments', 'record-options'],
    enabled: open,
    queryFn: async () => {
      const res = await apiFetch<z.infer<typeof optionsSchema>>('/api/v1/admin/finance/payments/options', {
        method: 'GET',
        dataSchema: optionsSchema,
      });
      if (!res.success) throw new Error(res.message || 'Unable to load options');
      return res.data;
    },
  });

  if (!open) return null;

  const branches = optionsQuery.data?.branches ?? [];
  const members = optionsQuery.data?.members ?? [];
  const activeBranchId = branchId || branches[0]?.id || '';
  const filteredMembers = activeBranchId ? members.filter((m) => m.branchId === activeBranchId) : members;
  const activeMemberId = memberId || filteredMembers[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amountMajor);
    if (!activeBranchId || !activeMemberId) {
      setError('Select a branch and member.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid positive payment amount.');
      return;
    }
    const taxNum = Number(taxPct);
    const taxRateBps = Number.isFinite(taxNum) ? Math.max(0, Math.min(10_000, Math.round(taxNum * 100))) : 0;
    setError('');
    setPending(true);
    try {
      const res = await apiFetch<z.infer<typeof recordPaymentSchema>>('/api/v1/admin/finance/payments', {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          branchId: activeBranchId,
          memberId: activeMemberId,
          amountMinor: Math.round(amt * 100),
          currency: 'INR',
          method,
          taxRateBps,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        }),
        dataSchema: recordPaymentSchema,
      });
      if (!res.success) {
        setError(res.message || 'Unable to record payment.');
        return;
      }
      toast.success(`Recorded ${res.data.invoiceNumber} (${res.data.receiptNumber}).`, { id: 'admin-record-payment-ok' });
      setAmountMajor('');
      setNotes('');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : 'Unable to record payment.');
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
            Record Payment
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close record payment dialog"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(ev) => void handleSubmit(ev)} className="space-y-4 p-5">
          <div>
            <label htmlFor="rec-pay-branch" className="mb-1 block text-xs font-semibold text-secondary">Branch</label>
            <select
              id="rec-pay-branch"
              data-testid="admin_finance-record-branch"
              value={activeBranchId}
              onChange={(e) => { setBranchId(e.target.value); setMemberId(''); }}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rec-pay-member" className="mb-1 block text-xs font-semibold text-secondary">Member</label>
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
              <label htmlFor="rec-pay-amount" className="mb-1 block text-xs font-semibold text-secondary">Amount (INR)</label>
              <input
                id="rec-pay-amount"
                data-testid="admin_finance-record-amount"
                type="number"
                step="0.01"
                min="1"
                value={amountMajor}
                onChange={(e) => setAmountMajor(e.target.value)}
                placeholder="e.g. 1500"
                className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <div>
              <label htmlFor="rec-pay-tax" className="mb-1 block text-xs font-semibold text-secondary">GST % (incl.)</label>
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
            <label htmlFor="rec-pay-method" className="mb-1 block text-xs font-semibold text-secondary">Payment Method</label>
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
            <label htmlFor="rec-pay-notes" className="mb-1 block text-xs font-semibold text-secondary">Notes (Optional)</label>
            <input
              id="rec-pay-notes"
              data-testid="admin_finance-record-notes"
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Monthly fee collected at desk"
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          {error && <p role="alert" className="text-xs text-danger-text">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || optionsQuery.isPending}
              data-testid="admin_finance-record-submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {pending && <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              Save Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
