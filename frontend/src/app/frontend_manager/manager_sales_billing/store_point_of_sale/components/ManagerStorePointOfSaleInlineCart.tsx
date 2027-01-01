// RESPONSIBILITY: Renders the inline Point-of-Sale checkout cart, payment selector, and WhatsApp/Print triggers; does not own order API mutations.
'use client';

import { Loader2, Minus, Plus, Printer, Send, ShoppingCart, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import ManagerStorePointOfSaleEmptyState from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSaleEmptyState';
import { PAYMENT_METHODS } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products_shared.constants';
import type { OrderItem, Product } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_sales_billing_store_point_of_sale.types';
import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStoreProductsFormatters';

interface ManagerStorePointOfSaleInlineCartProps {
  products: Product[];
  orderItems: OrderItem[];
  orderTotal: number;
  orderMethod: string;
  setOrderMethod: (method: string) => void;
  sendViaWhatsapp: boolean;
  setSendViaWhatsapp: (value: boolean) => void;
  customerPhone: string;
  setCustomerPhone: (phone: string) => void;
  updateOrderQty: (productId: string, qty: number) => void;
  removeFromOrder: (productId: string) => void;
  placeOrder: () => void;
  saving: boolean;
}

/** @description Renders the inline POS checkout cart sidebar with quantity steppers, payment method selector, and receipt actions. */
export default function ManagerStorePointOfSaleInlineCart({
  products,
  orderItems,
  orderTotal,
  orderMethod,
  setOrderMethod,
  sendViaWhatsapp,
  setSendViaWhatsapp,
  customerPhone,
  setCustomerPhone,
  updateOrderQty,
  removeFromOrder,
  placeOrder,
  saving,
}: ManagerStorePointOfSaleInlineCartProps) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <ShoppingCart size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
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
                  <p className="text-xs text-text-secondary">
                    {ManagerStoreProductsFormatCurrency(item.price, ManagerEnvConfig.currencyCode, locale)} {t('COPY_EACH')}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="flex items-center rounded-lg border border-border bg-card">
                    <button
                      type="button"
                      onClick={() => updateOrderQty(item.productId, item.qty - 1)}
                      aria-label={t('TEXT_DECREASE_QTY', { value: item.name })}
                      className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      data-testid={`manager_store-pos-inline-dec-${idx}`}
                    >
                      <Minus size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <span className="w-6 text-center text-xs font-semibold">{item.qty}</span>
                    <button
                      type="button"
                      disabled={!product || item.qty >= product.stock}
                      onClick={() => {
                        if (product && item.qty < product.stock) updateOrderQty(item.productId, item.qty + 1);
                      }}
                      aria-label={t('TEXT_INCREASE_QTY', { value: item.name })}
                      className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      data-testid={`manager_store-pos-inline-inc-${idx}`}
                    >
                      <Plus size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                  <span className="w-16 text-end text-xs font-bold text-text-primary">
                    {ManagerStoreProductsFormatCurrency(item.price * item.qty, ManagerEnvConfig.currencyCode, locale)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFromOrder(item.productId)}
                    aria-label={t('TEXT_REMOVE_FROM_ORDER', { value: item.name })}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center text-danger-text hover:bg-danger-bg rounded-lg cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    data-testid={`manager_store-pos-inline-rem-${idx}`}
                  >
                    <X size={18} strokeWidth={2} aria-hidden="true" />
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

        <label className="flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer min-h-11">
          <input
            type="checkbox"
            checked={sendViaWhatsapp}
            onChange={(e) => setSendViaWhatsapp(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
            className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="manager_store-pos-inline-whatsapp-phone"
          />
        )}

        <button
          type="button"
          onClick={placeOrder}
          aria-busy={saving}
          disabled={saving || orderItems.length === 0 || (sendViaWhatsapp && customerPhone.length !== 10)}
          className="min-h-11 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary flex items-center justify-center gap-2 hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="manager_store-pos-inline-submit"
        >
          {saving ? (
            <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : sendViaWhatsapp ? (
            <>
              <Send size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('COPY_SEND_WHATSAPP')}</span>
            </>
          ) : (
            <>
              <Printer size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('COPY_PRINT_BILL')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
