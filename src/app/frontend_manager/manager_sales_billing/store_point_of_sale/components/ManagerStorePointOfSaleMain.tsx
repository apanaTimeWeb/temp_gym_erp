// RESPONSIBILITY: Composes the inline Point-of-Sale counter workspace, POS modal, and thermal receipt; it does not own product transport or order mutation logic.
'use client';

import { Loader2, Minus, Package, Plus, Printer, RefreshCw, Search, Send, ShoppingCart, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import ManagerStorePointOfSaleEmptyState from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSaleEmptyState';
import ManagerStorePointOfSalePosModal from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSalePosModal';
import ManagerStorePointOfSaleThermalReceipt from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSaleThermalReceipt';
import { PAYMENT_METHODS, STORE_CATEGORY_FILTER_OPTIONS } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products_shared.constants';
import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsLogic';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/state/useManagerStoreProductsUiStore';
import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStoreProductsFormatters';

export default function StorePointOfSaleMain() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();
  const {
    products,
    isPending,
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
  } = useManagerStoreProductsLogic();

  const open = useManagerStoreProductsUiStore((s) => s.setShowOrderModal);
  const printData = useManagerStoreProductsUiStore((s) => s.printData);
  const toast = useManagerStoreProductsUiStore((s) => s.toast);
  const hideToast = useManagerStoreProductsUiStore((s) => s.hideToast);

  return (
    <section className="p-4 sm:p-6 space-y-5" aria-busy={isPending}>
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/35 bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#FF5A1F] via-[#F59E0B] to-[#10B981]" />
        <div className="space-y-1">
          <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_NEW_SALE_POS')}</h1>
          <p className="text-sm text-text-secondary">{t('COPY_POINT_OF_SALE_DESCRIPTION')}</p>
        </div>
        <button
          type="button"
          onClick={() => open(true)}
          className="min-h-11 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5A1F] to-[#F97316] text-white text-sm font-semibold hover:brightness-110 shadow-[0_4px_14px_rgba(255,90,31,0.3)] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
        <div role="alert" aria-live="assertive" className="rounded-2xl border border-danger bg-card p-5">
          <p className="font-semibold text-danger-text">{t('COPY_STORE_UNAVAILABLE')}</p>
          <p className="mt-1 text-sm text-text-secondary">{errorMessage || t('COPY_WE_COULDN_T_LOAD_STORE_MODULE_TRY_AGAIN')}</p>
          <button
            type="button"
            onClick={() => { void loadAll(); }}
            className="mt-3 min-h-11 rounded-xl bg-primary px-4 py-2 text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('COPY_TRY_AGAIN')}
          </button>
        </div>
      )}

      {!isPending && !isError && (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 items-start">
          {/* Product Selection Catalog */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 min-w-0">
                <Search size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('COPY_SEARCH_SELECT_PRODUCTS')}
                  aria-label={t('COPY_SEARCH_SELECT_PRODUCTS')}
                  className="min-h-11 w-full rounded-xl border border-border bg-input ps-10 pe-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
                  onClick={() => { void loadAll(); }}
                  aria-label={t('COPY_REFRESH_STORE')}
                  title={t('COPY_REFRESH_STORE')}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-input text-text-secondary hover:text-primary hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <RefreshCw size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            {products.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-input/60 p-8 text-center space-y-2">
                <Package size={28} className="mx-auto text-text-secondary" aria-hidden="true" />
                <p className="text-sm font-medium text-text-secondary">
                  {search ? `${t('COPY_NO_PRODUCTS_FOUND_MATCHING_QUOT')}${search}${t('COPY_QUOT')}` : t('COPY_NO_PRODUCTS_ADDED_YET')}
                </p>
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
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-input p-3.5 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-text-primary truncate">{product.name}</p>
                          <p className="text-xs text-text-secondary mt-0.5">
                            {product.category}
                            {product.unit ? ` · ${product.unit}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
                          {product.stock} {t('COPY_STOCK_1')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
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
                          className="min-h-10 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          data-testid={`manager_store-pos-inline-add-${product.id}`}
                        >
                          <Plus size={14} aria-hidden="true" />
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
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart size={18} className="text-primary" aria-hidden="true" />
                <h2 className="text-base font-bold text-text-primary">{t('COPY_CART')}</h2>
              </div>
              <span className="text-xs font-semibold text-text-secondary">
                {orderItems.reduce((sum, item) => sum + item.qty, 0)}
              </span>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {orderItems.length === 0 ? (
                <ManagerStorePointOfSaleEmptyState message={t('COPY_NO_ITEMS_ADDED')} />
              ) : (
                orderItems.map((item, idx) => {
                  const product = products.find((p) => p.id === item.productId);
                  return (
                    <div key={item.productId} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-input p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-text-primary truncate">
                          {item.name} {item.unit ? <span className="font-normal text-text-secondary">({item.unit})</span> : null}
                        </p>
                        <p className="text-[11px] text-text-secondary">
                          {ManagerStoreProductsFormatCurrency(item.price, ManagerEnvConfig.currencyCode, locale)} {t('COPY_EACH')}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="flex items-center rounded-lg border border-border bg-card">
                          <button
                            type="button"
                            onClick={() => updateOrderQty(item.productId, item.qty - 1)}
                            aria-label={t('TEXT_DECREASE_QTY', { value: item.name })}
                            className="min-h-9 min-w-9 inline-flex items-center justify-center text-text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                            data-testid={`manager_store-pos-inline-dec-${idx}`}
                          >
                            <Minus size={14} aria-hidden="true" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">{item.qty}</span>
                          <button
                            type="button"
                            disabled={!product || item.qty >= product.stock}
                            onClick={() => {
                              if (product && item.qty < product.stock) updateOrderQty(item.productId, item.qty + 1);
                            }}
                            aria-label={t('TEXT_INCREASE_QTY', { value: item.name })}
                            className="min-h-9 min-w-9 inline-flex items-center justify-center text-text-secondary hover:text-primary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                            data-testid={`manager_store-pos-inline-inc-${idx}`}
                          >
                            <Plus size={14} aria-hidden="true" />
                          </button>
                        </div>
                        <span className="w-16 text-end text-xs font-bold text-text-primary">
                          {ManagerStoreProductsFormatCurrency(item.price * item.qty, ManagerEnvConfig.currencyCode, locale)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromOrder(item.productId)}
                          aria-label={t('TEXT_REMOVE_FROM_ORDER', { value: item.name })}
                          className="min-h-9 min-w-9 inline-flex items-center justify-center text-danger-text hover:bg-danger-bg rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          data-testid={`manager_store-pos-inline-rem-${idx}`}
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-text-primary">{t('COPY_TOTAL_1')}</span>
                <span className="text-lg font-extrabold text-success-text">
                  {ManagerStoreProductsFormatCurrency(orderTotal, ManagerEnvConfig.currencyCode, locale)}
                </span>
              </div>

              <ManagerSearchableDropdown
                ariaLabel={t('COPY_METHOD')}
                value={orderMethod}
                onChange={(val) => setOrderMethod(String(val))}
                options={PAYMENT_METHODS.map((m) => ({ label: m, value: m }))}
                dataTestId="manager_store-pos-inline-payment-method"
              />

              <label className="flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendViaWhatsapp}
                  onChange={(e) => setSendViaWhatsapp(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-primary"
                  data-testid="manager_store-pos-inline-whatsapp-toggle"
                />
                <span>{t('COPY_WHATSAPP_BILL')}</span>
              </label>

              {sendViaWhatsapp && (
                <input
                  type="tel"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder={t('COPY_10_DIGIT_WHATSAPP_NUMBER')}
                  aria-label={t('COPY_10_DIGIT_WHATSAPP_NUMBER')}
                  className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid="manager_store-pos-inline-whatsapp-phone"
                />
              )}

              <button
                type="button"
                onClick={placeOrder}
                disabled={saving || orderItems.length === 0 || (sendViaWhatsapp && customerPhone.length !== 10)}
                className="min-h-11 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary flex items-center justify-center gap-2 hover:bg-primary-hover disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="manager_store-pos-inline-submit"
              >
                {saving ? (
                  <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" />
                ) : sendViaWhatsapp ? (
                  <>
                    <Send size={16} aria-hidden="true" />
                    <span>{t('COPY_SEND_WHATSAPP')}</span>
                  </>
                ) : (
                  <>
                    <Printer size={16} aria-hidden="true" />
                    <span>{t('COPY_PRINT_BILL')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <ManagerStorePointOfSalePosModal />
      {toast && (
        <div role={toast.type === 'error' ? 'alert' : 'status'} aria-live={toast.type === 'error' ? 'assertive' : 'polite'} className="rounded-xl border border-border bg-card p-3 text-sm text-text-primary" data-testid="manager-store-pos-toast">
          <span>{toast.message}</span>
          <button type="button" className="ml-3 min-h-11 px-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('COPY_CLOSE_POINT_SALE')} onClick={hideToast}>
            ×
          </button>
        </div>
      )}
      {printData && <ManagerStorePointOfSaleThermalReceipt data={printData} />}
    </section>
  );
}
