// RESPONSIBILITY: Composes the store-products catalog page, its KPI/grid/modal surfaces, and the add-product entry action; it does not own catalog API transport, query caching, or product validation.
"use client";
import { useTranslations } from 'next-intl';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/state/useManagerStoreProductsUiStore';
import ManagerStoreProductsCatalogKPIs from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogKPIs';
import ManagerStoreProductsCatalogProductGrid from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogProductGrid';
import ManagerStoreProductsCatalogProductModal from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogProductModal';
export default function StoreProductsCatalogMain() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const openAdd = useManagerStoreProductsUiStore((s) => s.openAddProduct);
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/35 bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#FBBF24] via-[#FF5A1F] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">Store Product Catalogue</h1>
        <button type="button" onClick={openAdd} className="relative shrink-0 min-h-11 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF5A1F] to-[#F97316] text-white text-sm font-semibold hover:brightness-110 shadow-[0_4px_14px_rgba(255,90,31,0.3)] cursor-pointer w-full sm:w-auto" data-testid="manager_sales_billing-store-products-catalog-main-button-add-product">{t('COPY_ADD_PRODUCT')}</button>
      </div>
      <ManagerStoreProductsCatalogKPIs />
      <ManagerStoreProductsCatalogProductGrid />
      <ManagerStoreProductsCatalogProductModal />
    </section>
  );
}
