// RESPONSIBILITY: Pure printable thermal receipt view extracted from OrderTable (Rule 15 ceiling).
'use client';

import { useLocale, useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_order_management/utils/ManagerStoreProductsFormatters';
import type { ManagerStoreProductsReceiptData } from '@/app/frontend_manager/manager_sales_billing/store_order_management/types/manager_store_products_thermal_receipt.types';

interface ManagerStoreOrderManagementPrintReceiptProps {
  readonly printData: ManagerStoreProductsReceiptData;
}

export default function ManagerStoreOrderManagementPrintReceipt({
  printData,
}: ManagerStoreOrderManagementPrintReceiptProps) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();
  const currency = printData.currency || ManagerEnvConfig.currencyCode;

  return (
    <section
      id="store-order-print-receipt"
      aria-label={t('COPY_PAYMENT_RECEIPT')}
      className="hidden print:block mx-auto w-full max-w-xs bg-page p-4 font-mono text-sm text-text-primary"
    >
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
        <thead>
          <tr>
            <th scope="col" className="py-1 text-start">{t('COPY_DESCRIPTION_1')}</th>
            <th scope="col" className="py-1 text-end">{t('COPY_AMOUNT')}</th>
          </tr>
        </thead>
        <tbody>
          {printData.items.map((item, index) => (
            <tr key={`${item.name}-${item.price}-${index}`}>
              <td className="py-1 pe-2">
                {item.name}
                {item.qty && item.qty > 1 ? (
                  <span className="block">
                    {item.qty}{t('COPY_X')}{ManagerStoreProductsFormatCurrency(item.price, currency, locale)}
                  </span>
                ) : null}
              </td>
              <td className="py-1 text-end">{ManagerStoreProductsFormatCurrency(item.amount, currency, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mb-3 flex justify-between border-t border-border pt-2 font-bold">
        <span>{t('COPY_TOTAL_2')}</span>
        <span>{ManagerStoreProductsFormatCurrency(printData.total, currency, locale)}</span>
      </div>
      <p className="text-xs"><strong>{t('COPY_PAID_VIA')}</strong> {printData.paymentMethod}</p>
      <footer className="mt-4 border-t border-border pt-3 text-center font-bold">{t('COPY_THANK_YOU')}</footer>
    </section>
  );
}
