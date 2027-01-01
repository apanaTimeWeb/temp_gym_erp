// RESPONSIBILITY: Renders ManagerStoreProductsCatalogProductGrid's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { Edit2, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import ManagerStoreProductsCatalogEmptyState from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogEmptyState';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/constants/ManagerStoreProductsCatalogLocalEnvConfig';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/constants/ManagerStoreProductsCatalogLocalPaginationDefaults';
import { STORE_CATEGORY_FILTER_OPTIONS, STORE_STOCK_FILTER_OPTIONS } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/constants/manager_store_products_shared.constants';

import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsLogic';
import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsFormatters';

const CATALOG_SKELETON_KEYS = [
  'cat-skel-a',
  'cat-skel-b',
  'cat-skel-c',
  'cat-skel-d',
  'cat-skel-e',
  'cat-skel-f',
  'cat-skel-g',
  'cat-skel-h',
] as const;

function getStockBadgeClass(stock: number, threshold?: number): string {
  const minThreshold = threshold ?? 10;
  if (stock <= minThreshold) return 'bg-danger text-on-danger';
  if (stock <= Math.max(minThreshold * 2, 25)) return 'bg-warning text-on-warning';
  return 'bg-success text-on-success';
}


/** @description Renders the ManagerStoreProductsCatalogProductGrid component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (7 documented module/import dependencies).. @edge-case Preserves error state. */
export default function ManagerStoreProductsCatalogProductGrid() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();

  const { confirm } = useConfirm();
  const {
    products, totalCount, isPending, isFetching, isError, errorMessage,
    search, debouncedSearch, setSearch,
    categoryFilter, setCategoryFilter, stockFilter, setStockFilter,
    hasActiveFilters, clearFilters,
    currentPage, setCurrentPage, openEditProduct, deleteProduct, saving, loadAll,
  } = useManagerStoreProductsLogic();

  const totalProducts = totalCount;
  const totalPages = Math.ceil(totalProducts / MANAGER_ITEMS_PER_PAGE) || 1;

  const filterBar = (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
      <div className="relative flex-1 min-w-0">
        <Search size={18} strokeWidth={2} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
        <input
          type="search"
          maxLength={120}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('COPY_SEARCH')}
          aria-label={t('COPY_SEARCH')}
          className="min-h-11 w-full rounded-xl border border-border-input bg-input ps-10 pe-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="manager_store-catalog-search-input"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-44">
          <ManagerSearchableDropdown
            ariaLabel={t('COPY_CATEGORY')}
            value={categoryFilter}
            onChange={(val) => setCategoryFilter(String(val))}
            options={STORE_CATEGORY_FILTER_OPTIONS.map((opt) => ({ label: t(opt.labelKey), value: opt.value }))}
            dataTestId="manager_store-catalog-category-filter"
          />
        </div>
        <div className="w-full sm:w-40">
          <ManagerSearchableDropdown
            ariaLabel={t('COPY_STOCK_2')}
            value={stockFilter}
            onChange={(val) => setStockFilter(String(val))}
            options={STORE_STOCK_FILTER_OPTIONS.map((opt) => ({ label: t(opt.labelKey), value: opt.value }))}
            dataTestId="manager_store-catalog-stock-filter"
          />
        </div>
        <button
          type="button"
          disabled={isFetching}
          aria-busy={isFetching}
          onClick={() => void loadAll()}
          aria-label={t('COPY_REFRESH_STORE')}
          title={t('COPY_REFRESH_STORE')}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-input text-text-secondary hover:bg-primary-subtle hover:text-primary-text cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="manager_store-catalog-refresh"
        >
          <RefreshCw size={18} strokeWidth={2} className={isFetching ? 'motion-safe:animate-spin' : undefined} aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  if (isPending) {
    return (
      <div className="space-y-4">
        {filterBar}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" role="status" aria-live="polite" aria-busy="true" aria-label={t('COPY_CATALOG_LOADING')}>
          {CATALOG_SKELETON_KEYS.map((key) => (
            <div key={key} className="motion-safe:animate-pulse bg-card rounded-xl border border-border p-4 h-64" aria-hidden="true">
              <div className="h-32 bg-input rounded-lg mb-4" />
              <div className="h-4 bg-input rounded w-3/4 mb-2" />
              <div className="h-4 bg-input rounded w-1/2 mb-4" />
              <div className="flex justify-between items-center mt-auto">
                <div className="h-6 bg-input rounded w-1/3" />
                <div className="h-8 bg-input rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4">
        {filterBar}
        <div role="alert" aria-live="assertive" data-testid="manager_store-store-managerstoreproductgrid-error" className="text-center py-12 px-4 bg-danger-bg rounded-2xl border border-danger">
          <p className="text-danger-text font-semibold">{errorMessage || t("TEXT_GENERIC_ERROR")}</p>
          <p className="text-sm text-text-secondary mt-1">{t("COPY_RETRY_REQUEST_1")}</p>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void loadAll()}
            data-testid="manager_store-store-managerstoreproductgrid-retry"
            className="mt-4 min-h-11 min-w-11 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t("COPY_RETRY")}
          </button>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    const message = debouncedSearch
      ? t('TEXT_NO_PRODUCTS_FOUND_MATCHING', { value: debouncedSearch })
      : t('COPY_NO_PRODUCTS_ADDED_YET');
    return (
      <div className="space-y-4">
        {filterBar}
        <ManagerStoreProductsCatalogEmptyState
          message={message}
          clearLabel={hasActiveFilters ? t('COPY_CLEAR_FILTERS') : undefined}
          onClearFilters={hasActiveFilters ? clearFilters : undefined}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 flex flex-col h-full min-h-96">
      {filterBar}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 flex-1 content-start">
        {products.map((p, mapIndex) => (
          <div 
            key={p.id} 
            className="border border-border rounded-2xl p-5 hover:border-primary hover:shadow-card bg-card motion-safe:transition-colors"
          >
            <div className="flex justify-between items-start gap-2 mb-3">
              <div className="min-w-0">
                <p className="font-semibold text-text-primary break-words">
                  {p.name} {p.unit && <span className="text-sm font-normal text-text-secondary ms-1">({p.unit})</span>}
                </p>
                <span data-testid={`manager_store-store-managerstoreproductgrid-status-edit-${mapIndex}`} className="inline-block mt-1 text-xs bg-info text-on-info px-2 py-0.5 rounded-full">
                  {p.category}
                </span>
              </div>
              <div className="flex gap-1 shrink-0">
                <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-input text-text-secondary hover:bg-primary-subtle hover:text-primary-text cursor-pointer motion-safe:transition-colors" data-testid={`manager_store-store-managerstoreproductgrid-button-edit-${mapIndex}`} 
                  onClick={() => openEditProduct(p)} 
                  
                  aria-label={t("TEXT_EDIT_PRODUCT", { value: p.name })}
                 type="button">
                  <Edit2 size={18} strokeWidth={2} aria-hidden="true"/>
                </button>
                <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-danger text-on-danger hover:bg-danger-bg hover:text-danger-text cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors" data-testid={`manager_store-store-managerstoreproductgrid-button-delete-product-${mapIndex}`} 
                  disabled={saving}
                  onClick={async () => {
                    const ok = await confirm({
                      title: t("COPY_DELETE_PRODUCT"),
                      message: t("TEXT_DELETE_PRODUCT_CONFIRM_MESSAGE", { value: p.name }),
                      type: 'danger',
                      confirmText: t("COPY_DELETE")
                    });
                    if (ok) void deleteProduct(p.id);
                  }}
                  
                  aria-label={t("TEXT_DELETE_PRODUCT", { value: p.name })}
                 type="button">
                  <Trash2 size={18} strokeWidth={2} aria-hidden="true"/>
                </button>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold text-text-primary">
                {ManagerStoreProductsFormatCurrency(p.price, ManagerEnvConfig.currencyCode, locale)}
              </span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${getStockBadgeClass(p.stock, p.reorderThreshold)}`} data-testid={`manager_store-managerstoreproductgrid-status-badge-${p.id}`}>
                {p.stock} {t("COPY_STOCK_1")}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <ManagerPagination data-testid="manager_store-managerstoreproductgrid-managerpagination-1" 
          currentPage={currentPage} 
          totalPages={totalPages} 
          totalItems={totalProducts} 
          itemsPerPage={MANAGER_ITEMS_PER_PAGE} 
          onPageChange={setCurrentPage} 
        />
      </div>
    </div>
  );
}

export const ManagerStoreProductsProductGrid = ManagerStoreProductsCatalogProductGrid;

