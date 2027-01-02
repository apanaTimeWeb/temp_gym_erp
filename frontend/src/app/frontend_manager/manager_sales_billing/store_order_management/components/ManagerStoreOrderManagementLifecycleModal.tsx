// RESPONSIBILITY: Accessible modal executing atomic store order cancel or return/restock with audit reason.
// DATA FLOW: OrderTable action -> cancelStoreOrder/returnStoreOrder API -> invalidate orders/products.
'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { StatusCodes } from 'http-status-codes';
import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { toast } from '@/lib/toast';

import {
  cancelStoreOrder,
  returnStoreOrder,
} from '@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.api';
import { ManagerStoreOrderManagementDomainError } from '@/app/frontend_manager/manager_sales_billing/store_order_management/utils/ManagerStoreOrderManagementDomainError';
import { getManagerStoreOrderManagementErrorMessage } from '@/app/frontend_manager/manager_sales_billing/store_order_management/utils/ManagerStoreOrderManagementErrorMessage';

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

function createOrderIdempotencyKey(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const val = ch === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

export default function ManagerStoreOrderManagementLifecycleModal({ target, onClose, onSuccess }: Props) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const keyRef = useRef<{ fp: string; key: string } | null>(null);

  useEffect(() => {
    if (!target) return;
    textareaRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pending) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, pending, onClose]);

  if (!target) return null;
  const isCancel = target.mode === 'CANCEL';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const clean = reason.trim();
    if (clean.length < 3) {
      setError(t('LIFECYCLE_REASON_MIN'));
      textareaRef.current?.focus();
      return;
    }
    setError('');
    setPending(true);
    const fp = `${target.mode}:${target.id}:${clean}`;
    if (keyRef.current?.fp !== fp) {
      keyRef.current = { fp, key: createOrderIdempotencyKey() };
    }
    try {
      const res = isCancel
        ? await cancelStoreOrder(target.id, clean, keyRef.current.key)
        : await returnStoreOrder(target.id, clean, keyRef.current.key);
      if (!res.success) {
        const safeMsg =
          typeof res.statusCode === 'number' && res.statusCode >= StatusCodes.INTERNAL_SERVER_ERROR
            ? t('LIFECYCLE_ERROR_FALLBACK')
            : res.message;
        throw new ManagerStoreOrderManagementDomainError(safeMsg || t('LIFECYCLE_ERROR_FALLBACK'), {
          statusCode: res.statusCode,
          errorCode: res.errorCode,
        });
      }
      keyRef.current = null;
      toast.success(res.message, { id: 'store-order-lifecycle-ok' });
      setReason('');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(getManagerStoreOrderManagementErrorMessage(err, t('LIFECYCLE_ERROR_FALLBACK')));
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
            {isCancel ? t('LIFECYCLE_CANCEL_TITLE') : t('LIFECYCLE_RETURN_TITLE')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label={t('LIFECYCLE_CLOSE_ARIA')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5" noValidate>
          <p className="text-sm text-text-secondary">
            {t('LIFECYCLE_DESC', { orderNumber: target.orderNumber })}
          </p>
          <div>
            <label htmlFor="store-order-lifecycle-reason" className="mb-1.5 block text-sm font-medium text-text-primary">
              {t('LIFECYCLE_REASON_LABEL')}
            </label>
            <textarea
              ref={textareaRef}
              id="store-order-lifecycle-reason"
              data-testid="manager_store-order-lifecycle-reason"
              rows={3}
              maxLength={300}
              value={reason}
              onChange={(e) => { setReason(e.target.value); if (error) setError(''); }}
              placeholder={t('LIFECYCLE_REASON_PLACEHOLDER')}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'store-order-lifecycle-error' : undefined}
              className="w-full rounded-xl border border-border-input bg-input px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {error && (
              <p
                id="store-order-lifecycle-error"
                role="alert"
                data-testid="manager_store-order-lifecycle-error"
                className="mt-1.5 text-xs text-danger-text"
              >
                {error}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-text-secondary hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('COPY_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              data-testid="manager_store-order-lifecycle-confirm"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-on-danger hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {pending && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
              {isCancel ? t('LIFECYCLE_CONFIRM_CANCEL') : t('LIFECYCLE_CONFIRM_RETURN')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
