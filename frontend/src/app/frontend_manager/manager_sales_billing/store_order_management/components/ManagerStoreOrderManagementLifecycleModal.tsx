// RESPONSIBILITY: Accessible modal executing atomic store order cancel or return/restock with audit reason.
// DATA FLOW: OrderTable action -> POST /api/v1/manager/store/orders/:id/{cancel,return} -> invalidate orders/products.
'use client';

import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { z } from 'zod';

import { apiFetch } from '@/lib/api';
import { toast } from '@/lib/toast';

export interface StoreOrderLifecycleModalTarget {
  id: string;
  orderNumber: string;
  mode: 'CANCEL' | 'RETURN';
}

interface Props {
  target: StoreOrderLifecycleModalTarget | null;
  onClose: () => void;
  onSuccess: () => void;
}

const lifecycleResponseSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  status: z.enum(['CANCELLED', 'REFUNDED']),
  returnStatus: z.enum(['NONE', 'FULL']),
  restockedItems: z.number().int().nonnegative(),
  restockedQty: z.number().int().nonnegative(),
  reversalJournalId: z.string().nullable(),
});

export default function ManagerStoreOrderManagementLifecycleModal({ target, onClose, onSuccess }: Props) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  if (!target) return null;
  const isCancel = target.mode === 'CANCEL';
  const endpoint = `/api/v1/manager/store/orders/${encodeURIComponent(target.id)}/${isCancel ? 'cancel' : 'return'}`;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = reason.trim();
    if (clean.length < 3) {
      setError('Enter at least 3 characters.');
      return;
    }
    setError('');
    setPending(true);
    try {
      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ reason: clean }),
        dataSchema: lifecycleResponseSchema,
      });
      if (!res.success) {
        setError(res.message || 'Unable to update order.');
        return;
      }
      toast.success(res.message, { id: 'store-order-lifecycle-ok' });
      setReason('');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : 'Unable to update order.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-order-lifecycle-title"
      data-testid="manager_store-order-lifecycle-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-floating shadow-dialog">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 id="store-order-lifecycle-title" className="text-base font-bold text-text-primary">
            {isCancel ? 'Cancel Order & Restock' : 'Return Order, Refund & Restock'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          <p className="text-sm text-text-secondary">
            Order <span className="font-mono font-semibold text-text-primary">{target.orderNumber}</span> will restock all items and post a reversing double-entry ledger journal.
          </p>
          <div>
            <label htmlFor="store-order-lifecycle-reason" className="mb-1.5 block text-sm font-medium text-text-primary">
              Reason
            </label>
            <textarea
              id="store-order-lifecycle-reason"
              data-testid="manager_store-order-lifecycle-reason"
              rows={3}
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason (minimum 3 characters)..."
              aria-invalid={Boolean(error)}
              className="w-full rounded-xl border border-border-input bg-input px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {error && (
              <p role="alert" data-testid="manager_store-order-lifecycle-error" className="mt-1.5 text-xs text-danger-text">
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
              data-testid="manager_store-order-lifecycle-confirm"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-on-danger hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {pending && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              {isCancel ? 'Confirm Cancel' : 'Confirm Return'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
