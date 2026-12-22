// RESPONSIBILITY: Composes the inline Point-of-Sale counter workspace, POS modal, and thermal receipt; it does not own product transport or order mutation logic.
'use client';

import { Package, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import ManagerStorePointOfSaleInlineCart from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSaleInlineCart';
import ManagerStorePointOfSalePosModal from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSalePosModal';
import { ManagerStorePointOfSaleSectionBoundary } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSaleSectionBoundary';
import ManagerStorePointOfSaleThermalReceipt from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSaleThermalReceipt';
import { STORE_CATEGORY_FILTER_OPTIONS } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products_shared.constants';
import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsLogic';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/state/useManagerStoreProductsUiStore';
import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStoreProductsFormatters';

export default function StorePointOfSaleMain() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();
  const {
    products,
    isPending,
    isFetching,
    isError,
    errorMessage,
    saving,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    orderItems,
    addToOrder,
    removeFromOrder,
    updateOrderQty,
    orderTotal,
    orderMethod,
    setOrderMethod,
    customerPhone,
    setCustomerPhone,
    sendViaWhatsapp,
    setSendViaWhatsapp,
    placeOrder,
    loadAll,
    hasActiveFilters,
    clearFilters,
  } = useManagerStoreProductsLogic();

  const open = useManagerStoreProductsUiStore((s) => s.setShowOrderModal);
  const printData = useManagerStoreProductsUiStore((s) => s.printData);
  const toast = useManagerStoreProductsUiStore((s) => s.toast);
  const hideToast = useManagerStoreProductsUiStore((s) => s.hideToast);

  return (
    <section className="p-4 sm:p-6 space-y-5" aria-busy={isPending}>
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_NEW_SALE_POS')}</h1>
          <p className="text-sm text-text-secondary">{t('COPY_POINT_OF_SALE_DESCRIPTION')}</p>
        </div>
        <button
          type="button"
          onClick={() => open(true)}
          className="min-h-11 px-5 py-2.5 rounded-xl bg-primary text-sm font-semibold text-on-primary hover:bg-primary-hover shadow-card shrink-0 cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="manager_sales_billing-store-point-of-sale-main-button-open-order-modal"
        >
          {t('COPY_NEW_SALE_POS')}
        </button>
      </div>

      {isPending && (
        <div role="status" aria-live="polite" aria-busy="true" aria-label={t('COPY_SELECT_PRODUCTS_ADD')} className="rounded-2xl border border-border bg-card p-5">
          <div className="h-4 w-2/3 rounded bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
          <div className="mt-3 h-10 rounded bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
        </div>
      )}

      {isError && (
        <div role="alert" aria-live="assertive" data-testid="manager_store-pos-error" className="rounded-2xl border border-danger bg-danger-bg p-5">
          <p className="font-semibold text-danger-text">{t('COPY_STORE_UNAVAILABLE')}</p>
          <p className="mt-1 text-sm text-text-secondary">{errorMessage || t('COPY_WE_COULDN_T_LOAD_STORE_MODULE_TRY_AGAIN')}</p>
          <button
            type="button"
            data-testid="manager_store-pos-retry"
            onClick={() => { void loadAll(); }}
            className="mt-3 min-h-11 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('COPY_TRY_AGAIN')}
          </button>
        </div>
      )}

      {!isPending && !isError && (
        <ManagerStorePointOfSaleSectionBoundary
          sectionName="workspace"
          title={t('POS_BOUNDARY_TITLE')}
          description={t('POS_BOUNDARY_MESSAGE')}
          retryLabel={t('POS_BOUNDARY_RETRY')}
          onRetry={() => { void loadAll(); }}
        >
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 items-start">
          {/* Product Selection Catalog */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 min-w-0">
                <Search size={18} strokeWidth={2} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
                <input
                  type="search"
                  maxLength={120}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('COPY_SEARCH_SELECT_PRODUCTS')}
                  aria-label={t('COPY_SEARCH_SELECT_PRODUCTS')}
                  className="min-h-11 w-full rounded-xl border border-border-input bg-input ps-10 pe-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid="manager_store-pos-inline-search"
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="w-44">
                  <ManagerSearchableDropdown
                    ariaLabel={t('COPY_CATEGORY')}
                    value={categoryFilter}
                    onChange={(val) => setCategoryFilter(String(val))}
                    options={STORE_CATEGORY_FILTER_OPTIONS.map((opt) => ({ value: opt.value, label: t(opt.labelKey) }))}
                    dataTestId="manager_store-pos-inline-category"
                  />
                </div>
                <button
                  type="button"
                  disabled={isFetching}
                  aria-busy={isFetching}
                  onClick={() => { void loadAll(); }}
                  aria-label={t('COPY_REFRESH_STORE')}
                  title={t('COPY_REFRESH_STORE')}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-input text-text-secondary hover:text-primary-text hover:bg-primary-subtle cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <RefreshCw size={18} strokeWidth={2} className={isFetching ? 'motion-safe:animate-spin' : undefined} aria-hidden="true" />
                </button>
              </div>
            </div>

            {products.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-input p-8 text-center space-y-3">
                <Package size={18} strokeWidth={2} className="mx-auto text-text-secondary" aria-hidden="true" />
                <p className="text-sm font-medium text-text-secondary">
                  {search ? t('TEXT_NO_PRODUCTS_FOUND_MATCHING', { value: search }) : t('COPY_NO_PRODUCTS_ADDED_YET')}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    data-testid="manager_store-pos-empty-clear-filters"
                    onClick={clearFilters}
                    className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-primary-subtle hover:text-primary-text cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    {t('COPY_CLEAR_FILTERS')}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {products.map((product) => {
                  const inCart = orderItems.find((item) => item.productId === product.id);
                  const outOfStock = product.stock <= 0;
                  const maxReached = Boolean(inCart && inCart.qty >= product.stock);
                  return (
                    <div
                      key={product.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-input p-3.5 motion-safe:transition-colors hover:border-primary"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-text-primary truncate">{product.name}</p>
                          <p className="text-xs text-text-secondary mt-0.5">
                            {product.category}
                            {product.unit ? ` · ${product.unit}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-border bg-card px-2 py-0.5 text-xs font-semibold text-text-secondary">
                          {product.stock} {t('COPY_STOCK_1')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                        <span className="text-sm font-bold text-text-primary">
                          {ManagerStoreProductsFormatCurrency(product.price, ManagerEnvConfig.currencyCode, locale)}
                        </span>
                        <button
                          type="button"
                          disabled={outOfStock || maxReached}
                          onClick={() => {
                            if (inCart) {
                              if (inCart.qty < product.stock) updateOrderQty(product.id, inCart.qty + 1);
                            } else {
                              addToOrder(product);
                            }
                          }}
                          className="min-h-11 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          data-testid={`manager_store-pos-inline-add-${product.id}`}
                        >
                          <Plus size={18} strokeWidth={2} aria-hidden="true" />
                          <span>{inCart ? `${t('COPY_CART')} (${inCart.qty})` : t('COPY_NEW_SALE')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inline Checkout Cart */}
          <ManagerStorePointOfSaleInlineCart
            products={products}
            orderItems={orderItems}
            orderTotal={orderTotal}
            orderMethod={orderMethod}
            setOrderMethod={setOrderMethod}
            sendViaWhatsapp={sendViaWhatsapp}
            setSendViaWhatsapp={setSendViaWhatsapp}
            customerPhone={customerPhone}
            setCustomerPhone={setCustomerPhone}
            updateOrderQty={updateOrderQty}
            removeFromOrder={removeFromOrder}
            placeOrder={placeOrder}
            saving={saving}
          />
        </div>
        </ManagerStorePointOfSaleSectionBoundary>
      )}

      <ManagerStorePointOfSalePosModal />
      {toast && (
        <div role={toast.type === 'error' ? 'alert' : 'status'} aria-live={toast.type === 'error' ? 'assertive' : 'polite'} className="flex items-center justify-between rounded-xl border border-border bg-card p-3 text-sm text-text-primary" data-testid="manager-store-pos-toast">
          <span>{toast.message}</span>
          <button type="button" className="ms-3 min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-text-primary cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('COPY_DISMISS_NOTIFICATION')} onClick={hideToast}>
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}
      {printData && <ManagerStorePointOfSaleThermalReceipt data={printData} />}
    </section>
  );
}
