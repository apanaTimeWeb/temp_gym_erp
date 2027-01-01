'use client';

import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** @description Error boundary fallback for the Store Product Catalogue route. */
export default function ManagerWorkflowError({ reset }: { reset: () => void }) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');

  return (
    <section
      className="min-h-dvh p-6 flex items-center justify-center"
      role="alert"
      aria-live="assertive"
      data-testid="manager_manager_sales_billing-store-products-catalog-error-boundary-fallback"
    >
      <div className="max-w-md w-full rounded-2xl border border-danger bg-card p-6 text-center space-y-4 shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold text-text-primary">{t('COPY_CATALOG_ERROR_TITLE')}</h2>
          <p className="text-sm text-text-secondary">{t('TEXT_GENERIC_ERROR')}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="min-h-11 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary text-sm font-semibold text-on-primary hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="manager_manager_sales_billing-store-products-catalog-error-boundary-button-retry"
        >
          {t('COPY_TRY_AGAIN')}
        </button>
      </div>
    </section>
  );
}
