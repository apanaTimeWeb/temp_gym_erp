// RESPONSIBILITY: Renders ManagerSalesOverviewToolbar's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useState } from 'react';

import { Download, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDebouncedValueCommit } from '@/app/frontend_manager/manager_sales_billing/sales_overview/hooks/useManagerSalesOverviewLocalDebouncedValueCommit';

import ManagerSalesOverviewDateFilterDropdown from '@/app/frontend_manager/manager_sales_billing/sales_overview/components/ManagerSalesOverviewDateFilterDropdown';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/ManagerSalesOverviewLocalEnvConfig';
import { SALES_VIEW_TO_TAB } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/manager_sales_overview_shared.constants';
import { useManagerSalesOverviewLogic } from '@/app/frontend_manager/manager_sales_billing/sales_overview/hooks/useManagerSalesOverviewLogic';
import { ManagerSalesOverviewFormatMinorDecimal } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewFormatters';

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** @description Renders the ManagerSalesOverviewToolbar component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (2 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerSalesOverviewToolbar() {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');

  const {
    view, search, setSearch, showToast, hasActiveFilters, clearFilters,
    overviewData, membershipReport, pendingTotalCount, allMembershipsTotal
  } = useManagerSalesOverviewLogic();
  const tab = SALES_VIEW_TO_TAB[view];
  const [prevSearch, setPrevSearch] = useState(search);
  const [localSearch, setLocalSearch] = useState(search);

  if (search !== prevSearch) {
    setPrevSearch(search);
    setLocalSearch(search);
  }


  useManagerInfrastructureDebouncedValueCommit(localSearch, search, setSearch, 300);

  return (
  <div className="bg-card rounded-2xl shadow-card border border-border p-4 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center justify-between mb-5">
  <div className="flex gap-2 flex-wrap items-center">
    <ManagerSalesOverviewDateFilterDropdown  data-testid="manager_sales-managersalestoolbar-sales-date-filter-dropdown-1"/>
    {hasActiveFilters && clearFilters && (
      <button type="button" onClick={clearFilters} data-testid="manager_sales-toolbar-clear-filters" className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border-input bg-input text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        <X size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('COPY_CLEAR_FILTERS')}</span>
      </button>
    )}
  </div>
  <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
  <div className="relative w-full sm:w-64">
    <Search size={18} strokeWidth={2} aria-hidden="true" className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"/>
    <input className="min-h-11 ps-9 pe-3 py-2 border border-border-input rounded-xl text-sm w-full bg-input text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="manager_sales-manager-sales-toolbar-input-value" 
      value={localSearch} 
      onChange={e => setLocalSearch(e.target.value)} 
      placeholder={t("COPY_SEARCH")} 
      
     aria-label={t("COPY_SEARCH")}/>
  </div>
  <button className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm border border-info bg-info-bg hover:opacity-90 rounded-xl text-info-text font-semibold motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer" data-testid="manager_sales-manager-sales-toolbar-button-export" 
    onClick={() => {
      let csv = '';
      let filename = 'sales_report.csv';
      const currency = ManagerEnvConfig.currencyCode.toUpperCase();
      if (tab === 'Revenue Overview' && overviewData.length > 0) {
        csv = `Month,Revenue (${currency}),Store Revenue (${currency}),New Members\n` + overviewData.map(d => `${sanitizeCsvCell(d.month)},${sanitizeCsvCell(ManagerSalesOverviewFormatMinorDecimal(d.revenue, currency))},${sanitizeCsvCell(ManagerSalesOverviewFormatMinorDecimal(d.storeRevenue ?? 0, currency))},${sanitizeCsvCell(d.newMembers ?? 0)}`).join('\n');
        filename = 'revenue_overview.csv';
      } else if (tab === 'Membership Report' && membershipReport.length > 0) {
        csv = `Plan,Receivable (${currency}),Received (${currency}),Remaining (${currency}),Refund (${currency})\n` + membershipReport.map(r => `${sanitizeCsvCell(r.plan)},${sanitizeCsvCell(ManagerSalesOverviewFormatMinorDecimal(r.receivable ?? 0, currency))},${sanitizeCsvCell(ManagerSalesOverviewFormatMinorDecimal(r.received ?? 0, currency))},${sanitizeCsvCell(ManagerSalesOverviewFormatMinorDecimal(r.remaining ?? 0, currency))},${sanitizeCsvCell(ManagerSalesOverviewFormatMinorDecimal(r.refund ?? 0, currency))}`).join('\n');
        filename = 'membership_report.csv';
      } else if (tab === 'Pending Payments') {
        // Export aggregate totals only; member names and contact details are personal data.
        csv = `Metric,Value\nPending Members,${sanitizeCsvCell(pendingTotalCount)}`;
        filename = 'pending_payment_summary.csv';
      } else if (tab === 'All Memberships') {
        // Do not export member-level identity/contact data from this synchronous client action.
        csv = `Metric,Value\nMembership Records,${sanitizeCsvCell(allMembershipsTotal)}`;
        filename = 'membership_summary.csv';
      }

      if (!csv) {
        showToast(t('COPY_NO_DATA_TO_EXPORT'), 'warning');
        return;
      }

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    }}
    
   type="button">
    <Download size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_EXPORT")}</button>
 </div>
 </div>
 );
}
