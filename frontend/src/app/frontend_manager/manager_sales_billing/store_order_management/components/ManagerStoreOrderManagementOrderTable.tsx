// RESPONSIBILITY: Renders ManagerStoreOrderManagementOrderTable's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import ManagerStoreOrderManagementEmptyState from '@/app/frontend_manager/manager_sales_billing/store_order_management/components/ManagerStoreOrderManagementEmptyState';
import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_order_management/config/manager_sales_billing_store_order_management.url_config';
import { Printer, MessageCircle, RefreshCw, Ban, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import ManagerStoreOrderManagementLifecycleModal, { type StoreOrderLifecycleModalTarget } from '@/app/frontend_manager/manager_sales_billing/store_order_management/components/ManagerStoreOrderManagementLifecycleModal';
import { useTranslations, useLocale } from 'next-intl';

import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import CopyButton from '@/components/ui/CopyButton';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructurePaginationDefaults';
import { GYM_DETAILS } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGymIdentity';



import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_order_management/hooks/useManagerStoreProductsLogic';
import { ManagerStoreProductsFormatCurrency, ManagerStoreProductsFormatDate } from '@/app/frontend_manager/manager_sales_billing/store_order_management/utils/ManagerStoreProductsFormatters';
import type { Order } from '@/app/frontend_manager/manager_sales_billing/store_order_management/types/manager_sales_billing_store_order_management.types';
import { MANAGER_STORE_PRODUCTS_STATUS_VALUES } from '@/app/frontend_manager/manager_sales_billing/store_order_management/constants/manager_store_products.constants';
import { STORE_PENDING_ORDER_STATUS } from '@/app/frontend_manager/manager_sales_billing/store_order_management/constants/manager_store_products_shared.constants';


/**
 * @description Renders/orchestrates the ManagerStoreProductsOrderTable user interface for the store module without owning sibling business logic.
 * @dependencies Module-local contracts and approved host infrastructure only (no cross-submodule imports).
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
const STORE_ORDER_COLUMN_COUNT = 6;
const ORDER_SKELETON_KEYS = ['ord-skel-a', 'ord-skel-b', 'ord-skel-c', 'ord-skel-d', 'ord-skel-e'] as const;

function formatOrderItemName(product?: { name?: string; unit?: string } | null): string {
  if (!product?.name) return '';
  return product.unit ? `${product.name} (${product.unit})` : product.name;
}

/** @description Renders the ManagerStoreOrderManagementOrderTable component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (9 documented module/import dependencies).. @edge-case Preserves error state. */
export default function ManagerStoreOrderManagementOrderTable() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();

  const { 
    orders, totalOrders, isPending, isError, errorMessage, loadAll, currentPage, setCurrentPage, setPrintData, printData, search, setSearch, hasActiveFilters, clearFilters
  } = useManagerStoreProductsLogic();
  const [lifecycleTarget, setLifecycleTarget] = useState<StoreOrderLifecycleModalTarget | null>(null);

  const handlePrint = (o: Order) => {
    const receiptRef = o.orderNumber?.trim() || `ORD-${o.id}`;
    setPrintData({ 
      gymName: GYM_DETAILS.name, 
      gymPhone: GYM_DETAILS.phone, 
      receiptNo: receiptRef, 
      date: ManagerStoreProductsFormatDate(o.createdAt, locale), 
      customerName: t('COPY_CUSTOMER'), 
      items: (o.items || []).map((i) => ({ 
        qty: i.qty,
        name: formatOrderItemName(i.product), 
        price: i.price, 
        amount: i.price * i.qty 
      })), 
      total: o.total,
      currency: o.currency || ManagerEnvConfig.currencyCode,
      paymentMethod: o.method 
    });
  };

  useEffect(() => {
    if (!printData) return;
    const printTimer = window.setTimeout(() => {
      if (typeof window.print === 'function') window.print();
    }, 100);
    const clearReceipt = () => setPrintData(null);
    window.addEventListener('afterprint', clearReceipt);
    return () => {
      window.clearTimeout(printTimer);
      window.removeEventListener('afterprint', clearReceipt);
    };
  }, [printData, setPrintData]);

  const handleWhatsApp = (o: Order) => {
    const orderCurrency = o.currency || ManagerEnvConfig.currencyCode;
    const itemsText = (o.items || []).map(i => {
      const name = formatOrderItemName(i.product);
      return `- ${name}\n  ${i.qty} x ${ManagerStoreProductsFormatCurrency(i.price, orderCurrency, locale)} = ${ManagerStoreProductsFormatCurrency(i.qty * i.price, orderCurrency, locale)}`;
    }).join('\n');

    const receiptRef = o.orderNumber?.trim() || `ORD-${o.id}`;
    const text = `*${GYM_DETAILS.name.toUpperCase()}*\n${t('COPY_PH')} ${GYM_DETAILS.phone}\n\n*${t('COPY_PAYMENT_RECEIPT')}*\n${t('COPY_RECEIPT_NO')} ${receiptRef}\n${t('COPY_DATE_1')} ${ManagerStoreProductsFormatDate(o.createdAt, locale)}\n\n${itemsText}\n\n*${t('COPY_TOTAL_2')} ${ManagerStoreProductsFormatCurrency(o.total, orderCurrency, locale)}*\n${t('COPY_PAID_VIA')} ${o.method}\n\n${t('COPY_THANK_YOU')}`;
    const url = `${MANAGER_STORE_PRODUCTS_API.INTEGRATIONS.WHATSAPP_WEB_BASE}/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  
  const totalPages = Math.ceil(totalOrders / MANAGER_ITEMS_PER_PAGE);

  if (isPending) {
    return (
      <div role="status" aria-busy="true" aria-label={t('COPY_ORDERS')} className="motion-safe:animate-pulse bg-card rounded-xl border border-border mt-4">
        {ORDER_SKELETON_KEYS.map((key) => (
          <div key={key} className="h-16 border-b border-border flex items-center px-4 gap-4">
            <div className="h-4 bg-input rounded w-16"></div>
            <div className="h-4 bg-input rounded w-24"></div>
            <div className="h-4 bg-input rounded w-20"></div>
            <div className="h-6 bg-input rounded-full w-20"></div>
            <div className="h-6 bg-input rounded-full w-20"></div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" data-testid="manager_store-orders-error" className="flex flex-col items-center justify-center gap-3 text-center py-16 px-4 bg-danger-bg rounded-2xl border border-danger mt-4">
        <p className="text-danger-text font-medium">{errorMessage || t("TEXT_GENERIC_ERROR")}</p>
        <button
          type="button"
          data-testid="manager_store-orders-retry"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_RETRY')}</span>
        </button>
      </div>
    );
  }

  return (
    <>
    <div className="flex flex-col h-full min-h-96 print:hidden gap-3">
      <label htmlFor="manager-store-orders-search" className="sr-only">{t('COPY_SEARCH')}</label>
      <input id="manager-store-orders-search" type="search" maxLength={120} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('COPY_SEARCH')} className="min-h-11 w-full max-w-sm rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div role="region" tabIndex={0} aria-label={t('COPY_ORDERS')} className="max-h-96 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          <ManagerInfrastructureResponsiveTable labels={[t('COPY_ORDER_ID'), t('COPY_TOTAL_1'), t('COPY_METHOD'), t('COPY_STATUS'), t('COPY_DATE_2'), t('COPY_RECEIPT')]}>
            <table className="w-full text-start border-collapse">
              <thead className="sticky top-0 z-10 bg-floating border-b border-border">
                <tr>
                  {[t('COPY_ORDER_ID'), t('COPY_TOTAL_1'), t('COPY_METHOD'), t('COPY_STATUS'), t('COPY_DATE_2'), t('COPY_RECEIPT')].map((h, idx) => (
                    <th
                      key={h}
                      className={`text-start text-xs font-bold text-text-secondary uppercase tracking-wider px-4 py-3.5 whitespace-nowrap ${
                        idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o, mapIndex) => {
                  const trimmedOrderNumber = o.orderNumber?.trim();
                  const ordIdStr = trimmedOrderNumber || (o.id.length > 16 ? `${t("COPY_ORD")}#${o.id.slice(-6)}` : `${t("COPY_ORD")}${String(o.id).padStart(4, '0')}`);
                  const receiptRef = trimmedOrderNumber || `ORD-${o.id}`;
                  return (
                    <tr
                      data-testid={`manager_store-store-managerstoreordertable-row-${o.id}`}
                      key={o.id} 
                      className="hover:bg-surface-hover motion-safe:transition-colors group"
                    >
                      <td className="md:sticky md:start-0 md:z-10 bg-card group-hover:bg-surface-hover md:border-e md:border-border px-4 py-3 text-sm font-mono text-text-primary whitespace-nowrap motion-safe:transition-colors">
                        <div className="flex items-center gap-2 min-w-0">
                          <span title={receiptRef} className="truncate">{ordIdStr}</span>
                          <CopyButton value={receiptRef} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-success-text whitespace-nowrap">
                        {ManagerStoreProductsFormatCurrency(o.total, o.currency || ManagerEnvConfig.currencyCode, locale)}
                      </td>
                      <td className="px-4 py-3 text-sm text-text-primary whitespace-nowrap">
                        {o.method}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span data-testid={`manager_store-store-managerstoreordertable-status-primary-${mapIndex}`} className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${o.status === MANAGER_STORE_PRODUCTS_STATUS_VALUES.PAID || o.status === MANAGER_STORE_PRODUCTS_STATUS_VALUES.COMPLETED ? 'bg-success text-on-success' : o.status === STORE_PENDING_ORDER_STATUS ? 'bg-warning-bg text-warning-text' : o.status === MANAGER_STORE_PRODUCTS_STATUS_VALUES.CANCELLED || o.status === MANAGER_STORE_PRODUCTS_STATUS_VALUES.REFUNDED ? 'bg-danger-bg text-danger-text' : 'bg-input text-text-secondary'}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">
                        {ManagerStoreProductsFormatDate(o.createdAt, locale)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-success text-on-success hover:opacity-90 motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                            data-testid={`manager_store-store-managerstoreordertable-button-whatsapp-receipt-${mapIndex}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleWhatsApp(o);
                            }}
                            aria-label={t("TEXT_WHATSAPP_RECEIPT_ORDER", { value: receiptRef })}
                            title={t("COPY_SEND_VIA_WHATSAPP")}
                            type="button"
                          >
                            <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                          <button
                            className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-input text-text-secondary hover:text-primary-text motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                            data-testid={`manager_store-store-managerstoreordertable-button-print-receipt-${mapIndex}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePrint(o);
                            }}
                            aria-label={t("TEXT_PRINT_RECEIPT_ORDER", { value: receiptRef })}
                            title={t("COPY_PRINT_RECEIPT")}
                            type="button"
                          >
                            <Printer size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                          {o.status === MANAGER_STORE_PRODUCTS_STATUS_VALUES.PAID && (
                            <>
                              <button
                                type="button"
                                data-testid={`manager_store-order-cancel-${o.id}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLifecycleTarget({ id: o.id, orderNumber: receiptRef, mode: 'CANCEL' });
                                }}
                                aria-label={`Cancel order ${receiptRef}`}
                                title="Cancel order & restock"
                                className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-warning-bg text-warning-text hover:opacity-90 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                              >
                                <Ban size={18} strokeWidth={2} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                data-testid={`manager_store-order-return-${o.id}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLifecycleTarget({ id: o.id, orderNumber: receiptRef, mode: 'RETURN' });
                                }}
                                aria-label={`Return order ${receiptRef}`}
                                title="Return, refund & restock"
                                className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-danger-bg text-danger-text hover:opacity-90 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                              >
                                <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={STORE_ORDER_COLUMN_COUNT} className="p-8 text-center">
                      <ManagerStoreOrderManagementEmptyState message={t("COPY_NO_ORDERS_FOUND")} actionLabel={hasActiveFilters ? t('COPY_CLEAR_FILTERS') : undefined} onAction={clearFilters} />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </ManagerInfrastructureResponsiveTable>
        </div>
        <div className="border-t border-border px-4 py-3 bg-card">
          <ManagerPagination data-testid="manager_store-managerstoreordertable-managerpagination-1" 
            currentPage={currentPage} 
            totalPages={totalPages} 
            totalItems={totalOrders} 
            itemsPerPage={MANAGER_ITEMS_PER_PAGE} 
            onPageChange={setCurrentPage} 
          />
        </div>
      </div>
    </div>
    {lifecycleTarget && (
      <ManagerStoreOrderManagementLifecycleModal
        target={lifecycleTarget}
        onClose={() => setLifecycleTarget(null)}
        onSuccess={() => void loadAll()}
      />
    )}
    {printData && (
      <section id="store-order-print-receipt" aria-label={t('COPY_PAYMENT_RECEIPT')} className="hidden print:block mx-auto w-full max-w-xs bg-page p-4 font-mono text-sm text-text-primary">
        <header className="mb-3 border-b border-border pb-3 text-center">
          <h1 className="text-lg font-bold uppercase">{printData.gymName}</h1>
          <p className="text-xs">{t('COPY_PH')}{printData.gymPhone}</p>
          <h2 className="mt-2 font-bold">{t('COPY_PAYMENT_RECEIPT')}</h2>
        </header>
        <div className="mb-3 space-y-1 text-xs">
          <p><strong>{t('COPY_RECEIPT_NO')}</strong> {printData.receiptNo}</p>
          <p><strong>{t('COPY_DATE_1')}</strong> {printData.date}</p>
          <p><strong>{t('COPY_MEMBER')}</strong> {printData.customerName}</p>
        </div>
        <table className="mb-3 w-full text-xs">
          <thead><tr><th className="py-1 text-start">{t('COPY_DESCRIPTION_1')}</th><th className="py-1 text-end">{t('COPY_AMOUNT')}</th></tr></thead>
          <tbody>{printData.items.map((item, index) => <tr key={`${item.name}-${item.price}-${index}`}><td className="py-1 pe-2">{item.name}{item.qty && item.qty > 1 ? <span className="block">{item.qty}{t('COPY_X')}{ManagerStoreProductsFormatCurrency(item.price, printData.currency || ManagerEnvConfig.currencyCode, locale)}</span> : null}</td><td className="py-1 text-end">{ManagerStoreProductsFormatCurrency(item.amount, printData.currency || ManagerEnvConfig.currencyCode, locale)}</td></tr>)}</tbody>
        </table>
        <div className="mb-3 flex justify-between border-t border-border pt-2 font-bold"><span>{t('COPY_TOTAL_2')}</span><span>{ManagerStoreProductsFormatCurrency(printData.total, printData.currency || ManagerEnvConfig.currencyCode, locale)}</span></div>
        <p className="text-xs"><strong>{t('COPY_PAID_VIA')}</strong> {printData.paymentMethod}</p>
        <footer className="mt-4 border-t border-border pt-3 text-center font-bold">{t('COPY_THANK_YOU')}</footer>
      </section>
    )}
    </>
  );
}

export const ManagerStoreProductsOrderTable = ManagerStoreOrderManagementOrderTable;

