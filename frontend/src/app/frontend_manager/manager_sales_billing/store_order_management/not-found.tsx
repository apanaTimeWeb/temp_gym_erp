import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { MANAGER_STORE_PRODUCTS_ROUTES } from '@/app/frontend_manager/manager_sales_billing/store_order_management/config/manager_sales_billing_store_order_management.url_config';

export default async function StoreOrderManagementMainNotFound() {
  const t = await getTranslations('MANAGER_STORE_PRODUCTS');
  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center p-8 text-center">
      <h2 className="text-4xl font-bold text-text-primary mb-4">404</h2>
      <h3 className="text-2xl font-semibold mb-2">{t('TEXT_404_TITLE')}</h3>
      <p className="text-text-secondary mb-8 max-w-md">{t('TEXT_404_DESCRIPTION')}</p>
      <Link
        href={MANAGER_STORE_PRODUCTS_ROUTES.PAGES.ORDERS}
        className="inline-flex min-h-11 items-center justify-center px-6 py-2 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('TEXT_404_RETURN')}
      </Link>
    </div>
  );
}
