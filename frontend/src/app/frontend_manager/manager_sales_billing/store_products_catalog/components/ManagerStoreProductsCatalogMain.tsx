// RESPONSIBILITY: Composes the store-products catalog page, its KPI/grid/modal/toast surfaces, and the add-product entry action; it does not own catalog API transport, query caching, or product validation.
'use client';

import { useTranslations } from 'next-intl';

import ManagerStoreProductsCatalogKPIs from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogKPIs';
import ManagerStoreProductsCatalogLocalToast from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogLocalToast';
import ManagerStoreProductsCatalogProductGrid from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogProductGrid';
import ManagerStoreProductsCatalogProductModal from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogProductModal';
import { ManagerStoreProductsCatalogSectionBoundary } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogSectionBoundary';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/state/useManagerStoreProductsUiStore';

/** @description Composes the autonomous Store Product Catalogue leaf page. */
export default function StoreProductsCatalogMain() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const openAdd = useManagerStoreProductsUiStore((s) => s.openAddProduct);
  const toast = useManagerStoreProductsUiStore((s) => s.toast);
  const hideToast = useManagerStoreProductsUiStore((s) => s.hideToast);

  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_STORE_PRODUCT_CATALOGUE')}</h1>
        <button
          type="button"
          onClick={openAdd}
          className="shrink-0 min-h-11 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover shadow-card cursor-pointer motion-safe:transition-colors w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="manager_sales_billing-store-products-catalog-main-button-add-product"
        >
          {t('COPY_ADD_PRODUCT')}
        </button>
      </div>
      {toast && (
        <ManagerStoreProductsCatalogLocalToast
          message={toast.message}
          type={toast.type}
          onClose={hideToast}
          data-testid="manager_sales_billing-store-products-catalog-toast"
        />
      )}
      <ManagerStoreProductsCatalogSectionBoundary
        sectionName="kpis"
        title={t('CATALOG_BOUNDARY_TITLE')}
        description={t('CATALOG_BOUNDARY_MESSAGE')}
        retryLabel={t('CATALOG_BOUNDARY_RETRY')}
      >
        <ManagerStoreProductsCatalogKPIs />
      </ManagerStoreProductsCatalogSectionBoundary>
      <ManagerStoreProductsCatalogSectionBoundary
        sectionName="grid"
        title={t('CATALOG_BOUNDARY_TITLE')}
        description={t('CATALOG_BOUNDARY_MESSAGE')}
        retryLabel={t('CATALOG_BOUNDARY_RETRY')}
      >
        <ManagerStoreProductsCatalogProductGrid />
      </ManagerStoreProductsCatalogSectionBoundary>
      <ManagerStoreProductsCatalogProductModal />
    </section>
  );
}
