'use client';

import { useTranslations } from 'next-intl';

/** @description Route loading skeleton for Store Point of Sale. */
export default function StorePointOfSaleMainLoading() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');

  return (
    <section className="p-4 sm:p-6 space-y-5" role="status" aria-live="polite" aria-busy="true" aria-label={t('COPY_POS_LOADING')}>
      <div className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5">
        <div className="h-80 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
        <div className="h-80 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
      </div>
    </section>
  );
}
