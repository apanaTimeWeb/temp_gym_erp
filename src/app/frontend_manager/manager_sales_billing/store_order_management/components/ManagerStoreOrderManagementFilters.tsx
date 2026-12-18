// RESPONSIBILITY: Renders ManagerStoreOrderManagementFilters's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { useManagerStoreProductsLogic } from '@/app/frontend_manager/manager_sales_billing/store_order_management/hooks/useManagerStoreProductsLogic';
import type { ManagerStoreProductsSortOrder } from '@/app/frontend_manager/manager_sales_billing/store_order_management/types/manager_sales_billing_store_order_management.types';


/** @description Renders the ManagerStoreOrderManagementFilters component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (3 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerStoreOrderManagementFilters() {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');

  const { startDate, setStartDate, endDate, setEndDate, sortOrder, setSortOrder, hasActiveFilters, clearFilters } = useManagerStoreProductsLogic();

  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-end bg-card p-4 rounded-xl border border-border">
      <div className="flex flex-wrap items-end gap-3 w-full sm:w-auto">
        <div className="flex flex-col w-full sm:w-auto">
          <label htmlFor="manager-managerstorefilters-field-1" className="text-xs text-text-secondary uppercase font-semibold mb-1">{t("COPY_START_DATE")}</label>
          <input id="manager-managerstorefilters-field-1" className="min-h-11 px-3 py-2 text-sm rounded-lg border border-border-input bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="manager_store-manager-store-filters-input-date-1" 
            type="date"
            max={endDate || undefined}
            value={startDate} 
            onChange={e => setStartDate(e.target.value)} 
          />
        </div>
        <div className="flex flex-col w-full sm:w-auto">
          <label htmlFor="manager-managerstorefilters-field-2" className="text-xs text-text-secondary uppercase font-semibold mb-1">{t("COPY_END_DATE")}</label>
          <input id="manager-managerstorefilters-field-2" className="min-h-11 px-3 py-2 text-sm rounded-lg border border-border-input bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="manager_store-manager-store-filters-input-date-2" 
            type="date"
            min={startDate || undefined}
            value={endDate} 
            onChange={e => setEndDate(e.target.value)} 
          />
        </div>
        {hasActiveFilters && (
          <button type="button" onClick={clearFilters} data-testid="manager_store-filters-clear" className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-border-input bg-input text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <X size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY_CLEAR_FILTERS')}</span>
          </button>
        )}
      </div>
      <div className="flex flex-col w-full sm:w-auto">
        <label htmlFor="manager-managerstorefilters-field-3" className="text-xs text-text-secondary uppercase font-semibold mb-1">{t("COPY_SORT_DATE")}</label>
        <ManagerSearchableDropdown ariaLabel={t("COPY_SORT_DATE")} dataTestId="manager_store-managerstorefilters-managersearchabledropdown-1"
          value={sortOrder}
          onChange={(val) => setSortOrder(String(val) as ManagerStoreProductsSortOrder)}
          options={[
            { label: t("COPY_NEWEST_FIRST"), value: 'DESC' },
            { label: t("COPY_OLDEST_FIRST"), value: 'ASC' }
          ]}
         data-testid="manager_store-managerstorefilters-searchable-dropdown-1"/>
      </div>
    </div>
  );
}

export const ManagerStoreProductsFilters = ManagerStoreOrderManagementFilters;

