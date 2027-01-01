// RESPONSIBILITY: Renders ManagerExpenseRegisterAndReportingToolbar's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useEffect, useState } from 'react';
import { Download, Plus, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { EXPENSE_ALL_STATUS_FILTER, EXPENSE_STATUS_LABELS } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting_shared.constants';
import { useManagerExpenseRegisterAndReportingLogic } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingLogic';

/** @description Renders the ManagerExpenseRegisterAndReportingToolbar component for its owning Manager frontend boundary. @dependencies Searchable dropdown primitive and module logic hook. @edge-case Preserves debounced search, status/range URL sync, CSV export, and modal trigger. */
export default function ManagerExpenseRegisterAndReportingToolbar() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const { search, setSearch, statusFilter, setStatusFilter, openAdd, exportExpenses, range, setRange, startDate = '', endDate = '', setCustomDateRange } =
    useManagerExpenseRegisterAndReportingLogic();
  const [searchDraft, setSearchDraft] = useState(search);
  const [prevSearch, setPrevSearch] = useState(search);
  const [draftStart, setDraftStart] = useState<string | null>(null);
  const [draftEnd, setDraftEnd] = useState<string | null>(null);

  const effectiveStart = draftStart ?? startDate;
  const effectiveEnd = draftEnd ?? endDate;
  const hasInvalidOrder = Boolean(effectiveStart && effectiveEnd && effectiveStart > effectiveEnd);

  if (prevSearch !== search) {
    setPrevSearch(search);
    setSearchDraft(search);
  }

  // EFFECT: Debounce search input before updating URL query parameters.
  useEffect(() => {
    if (searchDraft === search) return;
    const timer = window.setTimeout(() => setSearch(searchDraft), 300);
    return () => window.clearTimeout(timer);
  }, [search, searchDraft, setSearch]);

  const statusOptions = [
    { value: EXPENSE_ALL_STATUS_FILTER, label: t('COPY_ALL_STATUSES') },
    ...Object.entries(EXPENSE_STATUS_LABELS).map(([val, label]) => ({
      value: val,
      label: val === 'PAID' ? t('COPY_STATUS_PAID') : val === 'PENDING' ? t('COPY_STATUS_PENDING') : label,
    })),
  ];

  const rangeOptions = [
    { value: 'this_month', label: t('COPY_RANGE_THIS_MONTH') },
    { value: 'last_month', label: t('COPY_RANGE_LAST_MONTH') },
    { value: 'last_3_months', label: t('COPY_RANGE_LAST_3_MONTHS') },
    { value: 'this_year', label: t('COPY_RANGE_THIS_YEAR') },
    { value: 'custom', label: t('COPY_RANGE_CUSTOM') },
  ];

  return (
    <div className="relative overflow-hidden flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-4 bg-card p-4 rounded-2xl border border-border shadow-card flex-wrap">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" aria-hidden="true" />
      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 flex-1 min-w-0">
        <h1 className="text-page-title font-extrabold tracking-tight text-text-primary me-2 shrink-0">
          {t('COPY_EXPENSES_2')}
        </h1>
        <div className="relative w-full sm:w-64">
          <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input
            className="w-full min-h-11 ps-10 pe-11 py-2 bg-input border border-border rounded-lg text-sm text-text-primary motion-safe:transition-colors motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="manager_expenses-manager-expenses-toolbar-input-text"
            type="text"
            placeholder={t('COPY_SEARCH_EXPENSES')}
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            aria-label={t('COPY_SEARCH_EXPENSES')}
          />
          {searchDraft && (
            <button
              type="button"
              onClick={() => {
                setSearchDraft('');
                setSearch('');
              }}
              aria-label={t('COPY_CLEAR_SEARCH')}
              data-testid="manager_expenses-toolbar-clear-search"
              className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="w-full sm:w-48">
          <ManagerSearchableDropdown
            dataTestId="manager_expenses-managerexpensestoolbar-managersearchabledropdown-1"
            value={statusFilter}
            onChange={(val) => setStatusFilter(val.toString())}
            options={statusOptions}
            className="bg-input"
            ariaLabel={t('COPY_ALL_STATUSES')}
          />
        </div>
        <div className="w-full sm:w-44">
          <ManagerSearchableDropdown
            dataTestId="manager_expenses-managerexpensestoolbar-date-filter"
            value={range}
            onChange={(val) => {
              setDraftStart(null);
              setDraftEnd(null);
              setRange(val.toString());
            }}
            options={rangeOptions}
            className="bg-input"
            ariaLabel={t('COPY_DATE_RANGE_FILTER')}
          />
        </div>
        {range === 'custom' && (
          <div className="flex flex-col gap-1 w-full sm:w-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="sr-only" htmlFor="manager-expenses-start-date">{t('COPY_START_DATE')}</label>
              <input
                id="manager-expenses-start-date"
                data-testid="manager_expenses-toolbar-start-date"
                type="date"
                value={effectiveStart}
                aria-invalid={hasInvalidOrder}
                onChange={(event) => {
                  const val = event.target.value;
                  setDraftStart(val);
                  if (val && effectiveEnd && val <= effectiveEnd) setCustomDateRange?.(val, effectiveEnd);
                }}
                className="min-h-11 bg-input border border-border rounded-lg px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              />
              <label className="sr-only" htmlFor="manager-expenses-end-date">{t('COPY_END_DATE')}</label>
              <input
                id="manager-expenses-end-date"
                data-testid="manager_expenses-toolbar-end-date"
                type="date"
                value={effectiveEnd}
                aria-invalid={hasInvalidOrder}
                onChange={(event) => {
                  const val = event.target.value;
                  setDraftEnd(val);
                  if (effectiveStart && val && effectiveStart <= val) setCustomDateRange?.(effectiveStart, val);
                }}
                className="min-h-11 bg-input border border-border rounded-lg px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              />
            </div>
            {hasInvalidOrder && (
              <p role="alert" data-testid="manager_expenses-date-range-error" className="text-xs font-medium text-danger-text">
                {t('TEXT_INVALID_DATE_RANGE')}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
        <button
          className="min-h-11 min-w-11 flex-1 sm:flex-none flex items-center justify-center gap-2 bg-input border border-border text-text-primary px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-surface-hover hover:text-primary-text motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="manager_expenses-manager-expenses-toolbar-button-export"
          onClick={() => exportExpenses()}
          type="button"
        >
          <Download size={18} strokeWidth={2} aria-hidden="true" />
          {t('COPY_EXPORT')}
        </button>
        <button
          data-testid="manager_expenses-manager-expenses-toolbar-add"
          onClick={openAdd}
          className="min-h-11 min-w-11 flex-1 sm:flex-none flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-2.5 rounded-lg text-sm font-bold shadow-card hover:bg-primary-hover motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:transition-[background-color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          type="button"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          {t('COPY_ADD_EXPENSE')}
        </button>
      </div>
    </div>
  );
}
