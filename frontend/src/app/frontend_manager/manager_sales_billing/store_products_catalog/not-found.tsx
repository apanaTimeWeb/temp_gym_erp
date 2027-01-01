'use client';

import Link from 'next/link';
import { PackageSearch } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { MANAGER_STORE_PRODUCTS_ROUTES } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/config/manager_sales_billing_store_products_catalog.url_config';

/** @description Not-found fallback for the Store Product Catalogue route. */
export default function StoreProductsCatalogMainNotFound() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');

  return (
    <section className="min-h-dvh p-6 flex items-center justify-center">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-6 text-center space-y-4 shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary-text">
          <PackageSearch size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-text-primary">{t('TEXT_404_TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('TEXT_404_DESCRIPTION')}</p>
        </div>
        <Link
          href={MANAGER_STORE_PRODUCTS_ROUTES.PATHS.LEAF}
          className="min-h-11 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary text-sm font-semibold text-on-primary hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('TEXT_404_RETURN')}
        </Link>
      </div>
    </section>
  );
}
