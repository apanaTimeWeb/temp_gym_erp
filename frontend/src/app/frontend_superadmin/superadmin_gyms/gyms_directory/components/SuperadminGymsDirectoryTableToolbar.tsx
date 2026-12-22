'use client';

// RESPONSIBILITY: Renders search, filters, column visibility and CSV export for the gyms table.

import React from 'react';
import { Search, SlidersHorizontal, Download } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { Plan } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/SuperadminGymsDirectoryTenantTypes';

export interface SuperadminGymsDirectoryTableToolbarProps {
  searchInput: string;
  handleSearchChange: (value: string) => void;
  statusParam: string;
  handleStatusChange: (status: string) => void;
  planParam: string;
  handlePlanChange: (plan: string) => void;
  plansMaster: Plan[];
  isColumnDropdownOpen: boolean;
  setIsColumnDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  columnDropdownRef: React.RefObject<HTMLDivElement | null>;
  visibleColumns: Record<string, boolean>;
  toggleColumn: (columnKey: string) => void;
  toggleableColumns: Array<{ key: string; labelKey: string }>;
  handleExportCsv: () => void;
}

const FILTER_CONTROL_CLASS =
  'min-h-11 w-full sm:w-auto ps-3.5 pe-8 py-1.5 border border-border rounded-lg text-xs sm:text-sm bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer';

/**
 * @description Toolbar for the gyms table with accessible labels and token-based styling.
 * @dependencies Consumes only props from the owning table component and next-intl labels.
 * @edge-case Keeps filter state controlled and export action live.
 */
export function SuperadminGymsDirectoryTableToolbar({
  searchInput,
  handleSearchChange,
  statusParam,
  handleStatusChange,
  planParam,
  handlePlanChange,
  plansMaster,
  isColumnDropdownOpen,
  setIsColumnDropdownOpen,
  columnDropdownRef,
  visibleColumns,
  toggleColumn,
  toggleableColumns,
  handleExportCsv,
}: SuperadminGymsDirectoryTableToolbarProps) {
  const t = useTranslations('superadmin_gyms');

  return (
    <div className="p-3.5 border-b border-border flex items-center justify-between gap-3 flex-wrap shrink-0 bg-card">
      <div className="flex items-center gap-2.5 flex-1 w-full sm:w-auto min-w-0 max-w-2xl flex-wrap">
        <div className="relative w-full sm:flex-1 sm:min-w-48">
          <Search
            size={18}
            strokeWidth={2}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={t('ui.search_gyms_placeholder')}
            aria-label={t('ui.search_gyms_a5d3597f')}
            className="min-h-11 w-full bg-input border border-border text-text-primary rounded-lg ps-9 pe-3.5 py-1.5 text-xs sm:text-sm placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          />
        </div>

        <select
          aria-label={t('ui.filter_by_status_aria')}
          value={statusParam}
          onChange={(e) => handleStatusChange(e.target.value)}
          className={FILTER_CONTROL_CLASS}
        >
          <option value="All">{t('ui.gym_status_all')}</option>
          <option value="ACTIVE">{t('ui.status_active')}</option>
          <option value="INACTIVE">{t('ui.suspended_8bf90683')}</option>
          <option value="TRIAL">{t('ui.status_trial')}</option>
          <option value="EXPIRED">{t('ui.status_expired')}</option>
          <option value="CANCELLED">{t('ui.status_cancelled')}</option>
        </select>

        <select
          aria-label={t('ui.filter_by_plan_aria')}
          value={planParam}
          onChange={(e) => handlePlanChange(e.target.value)}
          className={FILTER_CONTROL_CLASS}
        >
          <option value="All">{t('ui.gym_plan_all')}</option>
          {plansMaster.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative" ref={columnDropdownRef}>
          <button
            type="button"
            onClick={() => setIsColumnDropdownOpen((prev) => !prev)}
            aria-label={t('ui.columns_toggle_aria')}
            aria-expanded={isColumnDropdownOpen}
            className="min-h-11 px-3 py-1.5 border border-border rounded-lg text-xs sm:text-sm text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('ui.columns')}</span>
          </button>

          {isColumnDropdownOpen && (
            <div className="absolute end-0 top-full mt-1.5 w-60 bg-popover border border-border rounded-xl shadow-dialog p-2 z-40 space-y-1">
              <p className="text-xs font-semibold text-text-secondary px-2 py-1 uppercase tracking-wider">
                {t('ui.show_hide_columns')}
              </p>
              <div className="max-h-64 overflow-y-auto space-y-0.5">
                {toggleableColumns.map((col) => (
                  <label
                    key={col.key}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer select-none min-h-11"
                  >
                    <input
                      type="checkbox"
                      checked={visibleColumns[col.key]}
                      onChange={() => toggleColumn(col.key)}
                      className="rounded border-border text-text-primary focus-visible:ring-focus-ring cursor-pointer"
                    />
                    <span>{t(col.labelKey)}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          aria-label={t('ui.export_gyms_as_csv_cd1490d9')}
          className="flex min-h-11 items-center gap-1.5 px-3.5 py-1.5 border border-border rounded-lg text-xs sm:text-sm font-medium text-text-primary bg-input hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <Download size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('ui.export_csv')}</span>
        </button>
      </div>
    </div>
  );
}

export default SuperadminGymsDirectoryTableToolbar;
