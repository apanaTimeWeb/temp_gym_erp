// DATA FLOW: POS UI → confirmed order mutation → authoritative Store API response → print/WhatsApp/reset UI.
'use client';
import { useLocale, useTranslations } from 'next-intl';

import { WhatsAppFormatter } from '@/lib/whatsapp_formatter';
import type { ManagerConfirmType } from '@/components/ui/manager_confirm_modal/ManagerConfirmModalTypes';
import type { ManagerToastType } from '@/components/ui/manager_toast/ManagerToastTypes';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { GYM_DETAILS } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGymIdentity';

import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/config/manager_sales_billing_store_point_of_sale.url_config';
import { MANAGER_STORE_PRODUCTS_ORDERS_VIEW } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products_view.constants';
import { useManagerStoreProductsOrderMutations } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsOrderMutations';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/state/useManagerStoreProductsUiStore';
import { getManagerStorePointOfSaleErrorMessage } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStorePointOfSaleErrorToast';
import { ManagerStoreProductsFormatCurrency, ManagerStoreProductsFormatDate } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStoreProductsFormatters';
import type { ManagerStoreProductsReceiptData } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_store_products_thermal_receipt.types';
import type { OrderItem } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_sales_billing_store_point_of_sale.types';

/** @description Owns the Store POS draft and prints/sends receipts from the authoritative server response. */
export function useManagerStoreProductsOrder(
  setTab: (tab: typeof MANAGER_STORE_PRODUCTS_ORDERS_VIEW) => void,
  showToast: (message: string, type: ManagerToastType) => void,
  setPrintData: (data: ManagerStoreProductsReceiptData) => void,
  confirm: (args: { title: string; message: string; confirmText: string; cancelText: string; type: ManagerConfirmType }) => Promise<boolean>,
) {
  const ui = useManagerStoreProductsUiStore();
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();
  const hasDraftChanges = ui.orderItems.length > 0 || ui.customerPhone.length > 0 || ui.sendViaWhatsapp;
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(hasDraftChanges);
  const orderTotal = ui.orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const mutations = useManagerStoreProductsOrderMutations(
    ui.orderItems,
    ui.orderMethod,
    ui.customerPhone,
    ui.sendViaWhatsapp,
    orderTotal,
    async (response) => {
      const serverOrder = response.success ? response.data : undefined;
      const authoritativeTotal = serverOrder?.total ?? orderTotal;
      const authoritativeMethod = serverOrder?.method ?? ui.orderMethod;
      const receiptNo = serverOrder?.orderNumber || serverOrder?.id || t('TEXT_PENDING');
      const currency = serverOrder?.currency || ManagerEnvConfig.currencyCode;
      const lineItems = serverOrder?.items?.length
        ? serverOrder.items.map((item) => ({ name: item.product.unit ? `${item.product.name} (${item.product.unit})` : item.product.name, qty: item.qty, price: item.price, amount: item.price * item.qty }))
        : ui.orderItems.map((item: OrderItem) => ({ name: item.unit ? `${item.name} (${item.unit})` : item.name, qty: item.qty, price: item.price, amount: item.price * item.qty }));

      setTab(MANAGER_STORE_PRODUCTS_ORDERS_VIEW);
      showToast(response.message, 'success');
      if (ui.sendViaWhatsapp && ui.customerPhone) {
        const itemsRecord = lineItems.reduce<Record<string, string>>((acc, item) => {
          acc[`${item.qty}x ${item.name}`] = ManagerStoreProductsFormatCurrency(item.amount, currency, locale);
          return acc;
        }, {});
        const waText = WhatsAppFormatter.formatReceipt({
          title: GYM_DETAILS.name,
          subtitle: t('TEXT_RETAIL_INVOICE'),
          date: ManagerStoreProductsFormatDate(serverOrder?.createdAt ?? new Date().toISOString(), locale),
          customerInfo: { [t('TEXT_WHATSAPP_PHONE_LABEL')]: ui.customerPhone, [t('COPY_ORDER_ID')]: receiptNo },
          sections: [
            { title: t('TEXT_WHATSAPP_ITEMS_LABEL'), items: itemsRecord },
            { items: { [t('COPY_TOTAL_1')]: ManagerStoreProductsFormatCurrency(authoritativeTotal, currency, locale), [t('TEXT_WHATSAPP_PAYMENT_LABEL')]: authoritativeMethod } },
          ],
          footer: t('TEXT_THANK_YOU_VISIT_AGAIN'),
        });
        const rawPhone = ui.customerPhone.replace(/\D/g, '');
        const cleanPhone = rawPhone.startsWith('91') && rawPhone.length === 12 ? rawPhone : rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
        const popup = window.open(`${MANAGER_STORE_PRODUCTS_API.INTEGRATIONS.WHATSAPP_WEB_BASE}${cleanPhone ? `/${cleanPhone}` : ''}?text=${encodeURIComponent(waText)}`, '_blank', 'noopener,noreferrer');
        if (popup) popup.opener = null;
      } else {
        setPrintData({
          gymName: GYM_DETAILS.name,
          gymPhone: GYM_DETAILS.phone,
          receiptNo,
          date: ManagerStoreProductsFormatDate(serverOrder?.createdAt ?? new Date().toISOString(), locale),
          customerName: ui.customerPhone || t('TEXT_WALK_IN'),
          items: lineItems.map((item) => ({ name: item.name, qty: item.qty, price: item.price, amount: item.amount })),
          total: authoritativeTotal,
          currency,
          paymentMethod: authoritativeMethod,
        });
        window.setTimeout(() => { if (typeof window.print === 'function') window.print(); }, 100);
      }
      ui.resetOrder();
    },
  );

  const addToOrder = (product: { id: string; name: string; price: number; unit?: string }) => ui.setOrderItems((prev) => prev.some((item) => item.productId === product.id) ? prev : [...prev, { productId: product.id, qty: 1, name: product.name, price: product.price, unit: product.unit }]);
  const removeFromOrder = (productId: string) => ui.setOrderItems((prev) => prev.filter((item) => item.productId !== productId));
  const updateOrderQty = (productId: string, qty: number) => { if (qty <= 0) return removeFromOrder(productId); ui.setOrderItems((prev) => prev.map((item) => item.productId === productId ? { ...item, qty } : item)); };
  const placeOrder = async (extras?: { couponCode?: string; taxRateBps?: number }) => {
    if (!ui.orderItems.length) return;
    const confirmed = await confirm({ title: t('CONFIRM_SALE_TITLE'), message: t('CONFIRM_SALE_MESSAGE'), confirmText: t('CONFIRM_SALE'), cancelText: t('KEEP_EDITING'), type: 'warning' });
    if (!confirmed) return;
    try {
      await mutations.placeOrder(extras);
    } catch (error: unknown) {
      showToast(getManagerStorePointOfSaleErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error');
    }
  };
  const closeOrderModal = async () => { await confirmAndClose(() => { mutations.resetIdempotency(); ui.resetOrder(); }); };
  return {
    showOrderModal: ui.showOrderModal, setShowOrderModal: ui.setShowOrderModal, closeOrderModal,
    orderItems: ui.orderItems, setOrderItems: ui.setOrderItems, orderMethod: ui.orderMethod, setOrderMethod: ui.setOrderMethod,
    customerPhone: ui.customerPhone, setCustomerPhone: ui.setCustomerPhone, sendViaWhatsapp: ui.sendViaWhatsapp, setSendViaWhatsapp: ui.setSendViaWhatsapp,
    addToOrder, removeFromOrder, updateOrderQty, orderTotal, placeOrder, isPlacingOrder: mutations.isPlacingOrder,
  };
}
