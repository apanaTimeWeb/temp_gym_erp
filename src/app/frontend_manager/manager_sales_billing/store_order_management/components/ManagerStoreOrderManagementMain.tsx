// RESPONSIBILITY: Provides the store-order-management page shell and delegates order-list presentation to its feature view; it does not fetch orders, mutate order records, or define receipt business rules.
"use client";
import { useTranslations } from 'next-intl';
import ManagerStoreOrderManagementOrdersView from '@/app/frontend_manager/manager_sales_billing/store_order_management/components/ManagerStoreOrderManagementOrdersView';
export default function StoreOrderManagementMain() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-pink-500/30 bg-card dark:bg-gradient-to-br dark:from-[#291326] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F472B6] via-[#FF5A1F] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">Store Order Management</h1>
      </div>
      <ManagerStoreOrderManagementOrdersView />
    </section>
  );
}
