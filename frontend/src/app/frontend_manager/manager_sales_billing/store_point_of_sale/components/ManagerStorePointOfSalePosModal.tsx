// RESPONSIBILITY: Renders ManagerStorePointOfSalePosModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef, useState } from 'react';
import { z } from 'zod';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { Loader2, X, Printer, Plus, Minus, Send, Tag, Check } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { apiFetch } from '@/lib/api';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import ManagerStorePointOfSaleEmptyState from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSaleEmptyState';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/config/manager_sales_billing_store_point_of_sale.url_config';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';

import { PAYMENT_METHODS } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products_shared.constants';
import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsLogic';
import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStoreProductsFormatters';


/** @description Renders the ManagerStorePointOfSalePosModal component for its owning Manager frontend boundary. */
export default function ManagerStorePointOfSalePosModal() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();

 const { 
 showOrderModal, closeOrderModal, 
 products, 
 orderItems, addToOrder, removeFromOrder, updateOrderQty, orderTotal, 
 orderMethod, setOrderMethod, 
 customerPhone, setCustomerPhone, sendViaWhatsapp, setSendViaWhatsapp,
 saving, placeOrder 
 } = useManagerStoreProductsLogic();

  const [couponCode, setCouponCode] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState<number>(0);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string>('');
  const [taxRateBps, setTaxRateBps] = useState<number>(0);

  const handleApplyCoupon = async () => {
    setCouponError('');
    const code = couponCode.trim().toUpperCase();
    if (!code || orderTotal <= 0) return;
    setCouponLoading(true);
    try {
      const schema = z.object({
        couponId: z.string(),
        code: z.string(),
        discountType: z.enum(['FLAT', 'PERCENT']),
        discountMinor: z.number().int().nonnegative(),
        currency: z.string().length(3),
        finalSubtotalMinor: z.number().int().nonnegative(),
      });
      const res = await apiFetch<z.infer<typeof schema>>(MANAGER_STORE_PRODUCTS_API.VALIDATE_COUPON, {
        method: 'POST',
        body: JSON.stringify({ code, subtotalMinor: orderTotal }),
        dataSchema: schema,
      });
      if (!res.success || !res.data) {
        setCouponError(res.message || t('TEXT_COUPON_INVALID'));
        return;
      }
      setAppliedCouponCode(res.data.code);
      setAppliedCoupon(`${res.data.code} (-${ManagerStoreProductsFormatCurrency(res.data.discountMinor, res.data.currency, locale)})`);
      setCouponDiscount(res.data.discountMinor);
    } catch (err: unknown) {
      setCouponError(err instanceof Error && err.message ? err.message : t('TEXT_COUPON_INVALID'));
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setCouponCode('');
    setCouponError('');
  };

  const taxableSubtotal = Math.max(0, orderTotal - couponDiscount);
  const gstMinor = taxRateBps > 0 ? Math.round((taxableSubtotal * taxRateBps) / 10000) : 0;
  const finalTotal = taxableSubtotal + gstMinor;
  let submitButtonContent = <><Printer size={18} strokeWidth={2} aria-hidden="true"/>{t("COPY_PRINT_BILL")}</>;
  if (saving) {
    submitButtonContent = <Loader2 size={18} strokeWidth={2} className="text-on-primary motion-safe:animate-spin" aria-hidden="true" />;
  } else if (sendViaWhatsapp) {
    submitButtonContent = <><Send size={18} strokeWidth={2} aria-hidden="true"/>{t("COPY_SEND_WHATSAPP")}</>;
  }
  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: showOrderModal, onClose: () => { if (!saving) closeOrderModal(); } });

  if (!showOrderModal) return null;

 return (
 <div className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center p-4 overflow-y-auto">
 <div ref={dialogRef} tabIndex={-1} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-2xl max-h-dialog-desktop flex flex-col overflow-hidden border-2 border-warning" role="dialog" aria-modal="true" aria-labelledby="managerstoreposmodal-dialog-title">
 <div className="shrink-0 bg-overlay px-6 py-4 border-b border-border flex items-center justify-between">
 <h3 className="text-lg font-bold text-text-primary" id="managerstoreposmodal-dialog-title">{t("COPY_NEW_SALE_POS")}</h3>
 <button data-testid="manager_store-manager-store-pos-modal-order-modal" 
 type="button"
 aria-label={t("COPY_CLOSE_POINT_SALE")}
 disabled={saving}
 onClick={closeOrderModal} 
 className="min-h-11 min-w-11 flex items-center justify-center p-2 rounded-lg hover:bg-primary-subtle text-text-secondary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
 >
 <X size={18} strokeWidth={2} aria-hidden="true"/>
 </button>
 </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 custom-scrollbar">
 
 {/* Product Grid */}
  <div>
  <div className="flex flex-col mb-3">
    <p className="text-sm font-medium text-text-secondary mb-2">{t("COPY_SELECT_PRODUCTS_ADD")}</p>
    <ManagerSearchableDropdown dataTestId="manager_store-managerstoreposmodal-managersearchabledropdown-1"
      value={''}
      onChange={(val) => {
        const p = products.find(prod => String(prod.id) === String(val));
        if (p) addToOrder(p);
      }}
      options={products.filter(p => p.stock > 0).map(p => ({ 
        label: `${p.name} ${p.unit ? `(${p.unit})` : ''} - ${ManagerStoreProductsFormatCurrency(p.price, ManagerEnvConfig.currencyCode, locale)} (${p.stock} ${t("COPY_STOCK_1")})`, 
        value: String(p.id) 
      }))}
      placeholder={t("COPY_SEARCH_SELECT_PRODUCTS")}
     data-testid="manager_store-managerstoreposmodal-searchable-dropdown-1"/>
  </div>
  </div>
 
 {/* Cart */}
 <div>
 <p className="text-sm font-medium text-text-secondary mb-3">{t("COPY_CART")}</p>
 <div className="space-y-2 min-h-25">
 {orderItems.length === 0 && (
 <ManagerStorePointOfSaleEmptyState message={t("COPY_NO_ITEMS_ADDED")} />
 )}
 {orderItems.map((i, mapIndex) => (
 <div key={i.productId} className="flex flex-col gap-2 p-2.5 bg-input rounded-lg border border-border">
 <div className="flex items-start justify-between gap-2">
 <div className="min-w-0 flex-1">
 <p className="text-xs font-medium text-text-primary break-words">{i.name} {i.unit && <span className="text-text-secondary font-normal">({i.unit})</span>}</p>
 <p className="text-xs text-text-secondary">{ManagerStoreProductsFormatCurrency(i.price, ManagerEnvConfig.currencyCode, locale)} {t("COPY_EACH")}</p>
 </div>
 <button className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 min-w-11 inline-flex items-center justify-center p-1 text-danger-text hover:text-danger-text cursor-pointer motion-safe:transition-colors" data-testid={`manager_store-store-managerstoreposmodal-button-remove-from-order-${mapIndex}`} type="button" aria-label={t("TEXT_REMOVE_FROM_ORDER", { value: i.name })}
   onClick={() => removeFromOrder(i.productId)}
 >
   <X size={18} strokeWidth={2} aria-hidden="true"/>
 </button>
 </div>
 <div className="flex items-center justify-between gap-2">
   <div className="flex items-center bg-overlay rounded border border-border">
     <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 min-w-11 inline-flex items-center justify-center p-1 text-text-secondary hover:text-primary-text cursor-pointer motion-safe:transition-colors" data-testid={`manager_store-store-managerstoreposmodal-button-decrease-quantity-for-${mapIndex}`} type="button" aria-label={t("TEXT_DECREASE_QTY", { value: i.name })}
       onClick={() => updateOrderQty(i.productId, i.qty - 1)}
     >
       <Minus size={18} strokeWidth={2} aria-hidden="true"/>
     </button>
     <span className="text-xs font-medium w-6 text-center">{i.qty}</span>
     <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 min-w-11 inline-flex items-center justify-center p-1 text-text-secondary hover:text-primary-text cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors" data-testid={`manager_store-store-managerstoreposmodal-button-increase-quantity-for-${mapIndex}`} type="button" aria-label={t("TEXT_INCREASE_QTY", { value: i.name })}
       onClick={() => {
         const product = products.find(p => p.id === i.productId);
         if (product && i.qty < product.stock) {
           updateOrderQty(i.productId, i.qty + 1);
         }
       }}
       disabled={!products.find(p => p.id === i.productId) || i.qty >= (products.find(p => p.id === i.productId)?.stock || 0)}
     >
       <Plus size={18} strokeWidth={2} aria-hidden="true"/>
     </button>
   </div>
   <p className="text-xs font-bold text-text-primary text-end">{ManagerStoreProductsFormatCurrency(i.price * i.qty, ManagerEnvConfig.currencyCode, locale)}</p>
 </div>
 </div>
 ))}
 </div>
 
 {/* Coupon Code Section */}
 <div className="mt-4 pt-3 border-t border-border space-y-2">
   <div className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary uppercase">
     <Tag size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
     <span>{t('TEXT_COUPON_SECTION_TITLE')}</span>
   </div>
   {!appliedCoupon ? (
     <div className="flex gap-2">
       <input
         type="text"
         maxLength={32}
         value={couponCode}
         onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
         placeholder={t('TEXT_COUPON_PLACEHOLDER')}
         aria-label={t('TEXT_COUPON_SECTION_TITLE')}
         className="min-h-11 flex-1 px-3 py-2 text-xs bg-input border border-border-input rounded-lg text-text-primary uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
       />
       <button
         type="button"
         onClick={() => void handleApplyCoupon()}
         disabled={!couponCode.trim() || couponLoading || orderTotal <= 0}
         data-testid="manager_store-pos-apply-coupon"
         className="min-h-11 px-4 py-2 text-xs font-semibold bg-primary text-on-primary rounded-lg hover:bg-primary-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
       >
         {couponLoading ? <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : t('TEXT_COUPON_APPLY')}
       </button>
     </div>
   ) : (
     <div className="flex items-center justify-between p-2 bg-success-bg border border-success rounded-lg text-xs">
       <div className="flex items-center gap-1.5 text-success-text font-semibold">
         <Check size={18} strokeWidth={2} aria-hidden="true" />
         <span>{appliedCoupon}</span>
       </div>
       <button
         type="button"
         onClick={handleRemoveCoupon}
         className="min-h-11 px-2 text-text-secondary hover:text-danger-text text-xs underline rounded-md cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
       >
         {t('TEXT_COUPON_REMOVE')}
       </button>
     </div>
   )}
   {couponError && (
     <p className="text-xs text-danger-text" role="alert" data-testid="manager_store-pos-coupon-error">{couponError}</p>
   )}
   <div className="pt-2">
     <label htmlFor="manager-pos-gst-rate" className="block text-xs font-semibold text-text-secondary uppercase mb-1">
       GST (%)
     </label>
     <select
       id="manager-pos-gst-rate"
       data-testid="manager_store-pos-gst-select"
       value={taxRateBps}
       onChange={(e) => setTaxRateBps(Number(e.target.value))}
       className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
     >
       <option value={0}>0% (No GST)</option>
       <option value={500}>5% GST</option>
       <option value={1200}>12% GST</option>
       <option value={1800}>18% GST</option>
       <option value={2800}>28% GST</option>
     </select>
   </div>
 </div>

 <div className="mt-4 pt-3 border-t border-border space-y-1.5">
 {(couponDiscount > 0 || gstMinor > 0) && (
   <div className="flex justify-between text-xs text-text-secondary">
     <span>{t('TEXT_COUPON_SUBTOTAL')}</span>
     <span>{ManagerStoreProductsFormatCurrency(orderTotal, ManagerEnvConfig.currencyCode, locale)}</span>
   </div>
 )}
 {couponDiscount > 0 && (
   <div className="flex justify-between text-xs text-success-text font-semibold">
     <span>{t('TEXT_COUPON_DISCOUNT')}</span>
     <span>-{ManagerStoreProductsFormatCurrency(couponDiscount, ManagerEnvConfig.currencyCode, locale)}</span>
   </div>
 )}
 {gstMinor > 0 && (
   <div className="flex justify-between text-xs text-text-secondary font-medium">
     <span>GST ({taxRateBps / 100}%)</span>
     <span>+{ManagerStoreProductsFormatCurrency(gstMinor, ManagerEnvConfig.currencyCode, locale)}</span>
   </div>
 )}
 <div className="flex justify-between mb-3">
 <span className="font-semibold text-text-primary">{t("COPY_TOTAL_1")}</span>
 <span className="font-bold text-lg text-success-text ">{ManagerStoreProductsFormatCurrency(finalTotal, ManagerEnvConfig.currencyCode, locale)}</span>
 </div>
 
 <ManagerSearchableDropdown dataTestId="manager_store-managerstoreposmodal-managersearchabledropdown-2"
 value={orderMethod}
 onChange={(val) => setOrderMethod(String(val))}
 className="mb-3"
 options={PAYMENT_METHODS.map(m => ({ label: m, value: m }))}
  data-testid="manager_store-managerstoreposmodal-searchable-dropdown-2"/>

 <label className="min-h-11 flex items-center gap-2 mb-3 cursor-pointer text-sm text-text-primary font-medium">
   <input className={ ["focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page", "w-4 h-4 rounded border-border accent-primary"].filter((value) => Boolean(value)).join(' ') } data-testid="manager_store-manager-store-pos-modal-input-checkbox-toggle" 
     type="checkbox" 
     checked={sendViaWhatsapp}
     onChange={e => setSendViaWhatsapp(e.target.checked)}
     
   />{t("COPY_WHATSAPP_BILL")}</label>

 {sendViaWhatsapp && (
   <input className="w-full min-h-11 border border-border-input rounded-xl px-4 py-2.5 text-sm mb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary" data-testid="manager_store-manager-store-pos-modal-input-value" 
     type="tel" maxLength={10} onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Enter|Delete|Arrow/.test(e.key)) e.preventDefault(); }}
     placeholder={t("COPY_10_DIGIT_WHATSAPP_NUMBER")}
     value={customerPhone}
     onChange={e => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
     
    aria-label={t("COPY_10_DIGIT_WHATSAPP_NUMBER")}/>
 )}

 <button data-testid="manager_store-manager-store-pos-modal-place-order" 
 onClick={() => void placeOrder({ couponCode: appliedCouponCode ?? undefined, taxRateBps })} 
 aria-busy={saving}
 disabled={saving || orderItems.length === 0 || (sendViaWhatsapp && customerPhone.length !== 10)} 
 className="min-h-11 min-w-32 w-full py-3 rounded-xl text-sm font-bold text-on-primary flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors bg-primary hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none" 
  type="button">
 {submitButtonContent}
 </button>
 </div>
 </div>
 
 </div>
 </div>
 </div>
 );
}

export const ManagerStoreProductsPosModal = ManagerStorePointOfSalePosModal;

