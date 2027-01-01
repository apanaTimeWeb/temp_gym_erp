// RESPONSIBILITY: Renders ManagerSalesOverviewTabs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useTranslations } from 'next-intl';

import { SALES_TABS, SALES_TAB_TO_VIEW, SALES_VIEW_TO_TAB } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/manager_sales_overview_shared.constants';
import { useManagerSalesOverviewLogic } from '@/app/frontend_manager/manager_sales_billing/sales_overview/hooks/useManagerSalesOverviewLogic';
import type { SalesTab } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/manager_sales_overview.types';

const SALES_TAB_LABEL_KEY: Record<SalesTab, string> = {
  'Revenue Overview': 'TAB_REVENUE_OVERVIEW',
  'Membership Report': 'TAB_MEMBERSHIP_REPORT',
  'Pending Payments': 'TAB_PENDING_PAYMENTS',
  'All Memberships': 'TAB_ALL_MEMBERSHIPS',
};

/** @description Provides the implementation for ManagerSalesOverviewTabs.tsx functionality within its module. @dependencies Local dependencies are owned by this feature module (2 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerSalesOverviewTabs() {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  const { view, setView } = useManagerSalesOverviewLogic();
  const activeTab = SALES_VIEW_TO_TAB[view];

  return (
    <div role="tablist" aria-label={t('COPY_PAYMENT_BILLING')} className="border-b border-border flex overflow-x-auto bg-card">
      {SALES_TABS.map((tabLabel, mapIndex) => {
        const selected = activeTab === tabLabel;
        return (
          <button
            id={`manager-sales-tab-${SALES_TAB_TO_VIEW[tabLabel]}`}
            className={`min-h-11 px-5 py-3.5 text-sm font-medium motion-safe:transition-colors border-b-2 whitespace-nowrap motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer ${
              selected
                ? 'text-primary-text bg-primary-subtle border-primary'
                : 'border-transparent text-text-secondary hover:text-primary-text'
            }`}
            data-testid={`manager_sales-sales-managersalestabs-button-primary-${mapIndex}`}
            key={tabLabel}
            role="tab"
            aria-selected={selected}
            aria-controls={`manager-sales-tabpanel-${SALES_TAB_TO_VIEW[tabLabel]}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => setView(SALES_TAB_TO_VIEW[tabLabel])}
            onKeyDown={(event) => {
              let nextIndex = mapIndex;
              if (event.key === 'ArrowRight') nextIndex = (mapIndex + 1) % SALES_TABS.length;
              else if (event.key === 'ArrowLeft') nextIndex = (mapIndex - 1 + SALES_TABS.length) % SALES_TABS.length;
              else if (event.key === 'Home') nextIndex = 0;
              else if (event.key === 'End') nextIndex = SALES_TABS.length - 1;
              else return;
              event.preventDefault();
              const nextTab = SALES_TABS[nextIndex] ?? SALES_TABS[0];
              event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus();
              setView(SALES_TAB_TO_VIEW[nextTab]);
            }}
            type="button"
          >
            {t(SALES_TAB_LABEL_KEY[tabLabel])}
          </button>
        );
      })}
    </div>
  );
}
