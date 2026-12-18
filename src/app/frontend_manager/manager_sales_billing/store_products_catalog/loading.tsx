'use client';

import { useTranslations } from 'next-intl';

/** @description Route loading skeleton for Store Product Catalogue. */
export default function StoreProductsCatalogMainLoading() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');

  return (
    <section className="p-4 sm:p-6 space-y-5" role="status" aria-live="polite" aria-busy="true" aria-label={t('COPY_CATALOG_LOADING')}>
      <div className="h-20 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
        <div className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
        <div className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
        <div className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="h-44 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
        <div className="h-44 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
        <div className="h-44 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
      </div>
    </section>
  );
}
