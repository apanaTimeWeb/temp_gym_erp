// RESPONSIBILITY: Provides the store-order-management page shell and delegates order-list presentation to its feature view; it does not fetch orders, mutate order records, or define receipt business rules.
"use client";
import { useTranslations } from 'next-intl';
import ManagerStoreOrderManagementOrdersView from '@/app/frontend_manager/manager_sales_billing/store_order_management/components/ManagerStoreOrderManagementOrdersView';
export default function StoreOrderManagementMain() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_STORE_ORDER_MANAGEMENT')}</h1>
      </div>
      <ManagerStoreOrderManagementOrdersView />
    </section>
  );
}
