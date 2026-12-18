// RESPONSIBILITY: Renders a catalog-local status or alert message with severity styling and a caller-owned dismiss action; it does not persist notifications or perform catalog mutations.
'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ManagerToastType } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/ManagerStoreProductsCatalogLocalToastTypes';

type ManagerLocalToastProps = {
  message: string;
  type: ManagerToastType;
  onClose: () => void;
  'data-testid'?: string;
};

const tone: Record<ManagerToastType, string> = {
  success: 'border-success bg-success-bg text-text-primary',
  error: 'border-danger bg-danger-bg text-text-primary',
  warning: 'border-warning bg-warning-bg text-text-primary',
  info: 'border-info bg-info-bg text-text-primary',
};

/** @description Accessible catalog-scoped toast banner. */
export default function ManagerStoreProductsCatalogLocalToast({
  message,
  type,
  onClose,
  'data-testid': testId,
}: ManagerLocalToastProps) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  if (!message.trim()) return null;

  return (
    <div
      data-testid={testId}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-sm shadow-card ${tone[type]}`}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label={t('COPY_DISMISS_NOTIFICATION')}
        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-text-primary cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="manager_manager_sales_billing-store-products-catalog-local-toast-button-dismiss"
      >
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
