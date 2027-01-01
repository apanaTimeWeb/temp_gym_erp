// RESPONSIBILITY: Renders ManagerStorePointOfSaleThermalReceipt's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useTranslations, useLocale } from 'next-intl';
import { createPortal } from 'react-dom';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerInfrastructureMounted } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureMounted';

import { ManagerStoreProductsFormatCurrency } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStoreProductsFormatters';
import type { ManagerStoreProductsThermalReceiptProps } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_store_products_thermal_receipt.types';

// DATA FLOW: feature print state → receipt component props → print portal → browser print stylesheet.




/** @description Renders the ManagerStorePointOfSaleThermalReceipt component for its owning Manager frontend boundary. @dependencies Data flow: feature print state → receipt component props → print portal → browser print stylesheet. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerStorePointOfSaleThermalReceipt(props: ManagerStoreProductsThermalReceiptProps) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const locale = useLocale();

 const { data } = props;

 const mounted = useManagerInfrastructureMounted();

 if (!data || !mounted) return null;

 const receiptCurrency = data.currency || ManagerEnvConfig.currencyCode;

 const receiptContent = (
 <div id="thermal-receipt" className="hidden print:block p-4 mx-auto bg-page text-text-primary font-mono leading-tight break-words thermalReceipt">
 <div className="text-center border-border pb-2 mb-2 thermalDividerBottom">
 <h2 className="font-bold text-lg uppercase tracking-wider">{data.gymName}</h2>
 <p className="text-xs">{t("COPY_PH")}{data.gymPhone}</p>
 <p className="font-bold mt-1 text-sm">{t("COPY_PAYMENT_RECEIPT")}</p>
 </div>
 
 <div className="mb-3 space-y-0.5 text-xs">
 <p><span className="font-bold">{t("COPY_RECEIPT_NO")}</span> {data.receiptNo}</p>
 <p><span className="font-bold">{t("COPY_DATE_1")}</span> {data.date}</p>
 <p><span className="font-bold">{t("COPY_MEMBER")}</span> {data.customerName}</p>
 </div>
 
 <table className="w-full mb-2 text-xs">
 <thead className="border-border thermalDividerTopBottom">
 <tr>
 <th className="text-start font-bold py-1.5">{t("COPY_DESCRIPTION_1")}</th>
 <th className="text-end font-bold py-1.5">{t("COPY_AMOUNT")}</th>
 </tr>
 </thead>
 <tbody className="border-border thermalDividerBottomOnly">
 {data.items.map((item) => (
 <tr key={`${item.name}-${item.price}-${item.amount}-${item.qty ?? 1}`}>
 <td className="py-1.5 pe-1">
 {item.name}
 {item.qty && item.qty > 1 && (
 <span className="block text-text-primary mt-0.5 thermalSmallText">
 {item.qty}{t("COPY_X")}{ManagerStoreProductsFormatCurrency(item.price, receiptCurrency, locale)}
 </span>
 )}
 </td>
 <td className="text-end py-1.5 align-top">{ManagerStoreProductsFormatCurrency(item.amount, receiptCurrency, locale)}</td>
 </tr>
 ))}
 </tbody>
 </table>
 
 <div className="flex justify-between font-bold text-base mb-2">
 <span>{t("COPY_TOTAL_2")}</span>
 <span>{ManagerStoreProductsFormatCurrency(data.total, receiptCurrency, locale)}</span>
 </div>
 
 <div className="mb-4 text-xs">
 <p><span className="font-bold">{t("COPY_PAID_VIA")}</span> {data.paymentMethod}</p>
 </div>
 
 <div className="text-center border-border pt-2 mt-3 thermalDividerTop">
 <p className="font-bold uppercase mb-0.5 text-sm">{t("COPY_THANK_YOU")}</p>
 <p className="thermalSmallText">{t("COPY_NO_REFUND_NO_EXCHANGE")}</p>
 <p className="mt-0.5 thermalSmallText">{t("COPY_GENERATED_GYMSMART_MANAGER")}</p>
 </div>
 </div>
 );

 return createPortal(receiptContent, document.body);
}

export const ManagerStoreProductsThermalReceipt = ManagerStorePointOfSaleThermalReceipt;

