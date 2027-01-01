"use client";
// RESPONSIBILITY: Renders the side-by-side financial and operational branch comparison matrix table.
// DATA FLOW: Selected ComparisonBranch[] & metricFilter -> accessible sticky comparison table.

import { useTranslations } from 'next-intl';
import { Building2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { CopyButton } from '@/components/ui/CopyButton';
import {
  COMPARISON_METRIC_FILTER,
  COMPARISON_STATUS_STYLES,
  DEFAULT_PROFIT_MARGIN_HIGH_THRESHOLD,
} from '@/app/frontend_admin/admin_gyms/gyms_comparison/constants/AdminGymsComparisonConstants';
import { calculateComparisonMarginPercent } from '@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonFormatCurrency';
import type { ComparisonBranch, ComparisonMetricFilter } from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

export interface AdminGymsComparisonTableProps {
  branches: ComparisonBranch[];
  metricFilter: ComparisonMetricFilter;
  formatCurrency: (val: number, currencyCode?: string) => string;
}

export type GymsComparisonTableProps = AdminGymsComparisonTableProps;

export function AdminGymsComparisonTable({
  branches,
  metricFilter,
  formatCurrency,
}: AdminGymsComparisonTableProps) {
  const t = useTranslations();

  return (
    <section className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="border-b border-border px-4 sm:px-6 py-4">
        <h2 className="text-base font-bold text-text-primary">{t('admin_gyms_comparison.table_heading')}</h2>
        <p className="text-xs text-secondary mt-0.5">{t('admin_gyms_comparison.table_subheading')}</p>
      </div>

      <div className="overflow-x-auto max-h-160 overflow-auto">
        <table data-admin-responsive-table className="w-full md:min-w-200 text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
          <thead className="sticky top-0 z-10 bg-floating">
            <tr className="border-b border-border">
              <th scope="col" className="sticky start-0 z-10 bg-floating border-e border-border p-4 text-start text-xs font-bold uppercase tracking-wider text-secondary w-64">
                {t('admin_gyms_comparison.table_metric_col')}
              </th>
              {branches.map((branch) => (
                <th scope="col" key={branch.id} className="p-4 text-start text-sm font-bold text-text-primary min-w-48">
                  <div className="flex items-center gap-1.5">
                    <Building2 size={18} strokeWidth={2} className="text-primary shrink-0" aria-hidden="true" />
                    <span>{branch.name}</span>
                    <CopyButton text={branch.name} label={branch.name} />
                  </div>
                  {' · '}
                  <span className="text-xs font-normal text-secondary">
                    {branch.location} ({branch.branchCode || '—'})
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
              <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                {t('admin_gyms_comparison.row_status')}
              </td>
              {branches.map((branch) => {
                const normalizedStatus = branch.status.toUpperCase();
                const isActive = normalizedStatus === 'ACTIVE';
                const statusStyle = isActive ? COMPARISON_STATUS_STYLES.active : COMPARISON_STATUS_STYLES.inactive;
                return (
                  <td key={branch.id} className="p-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold uppercase ${statusStyle}`}>
                      {isActive ? <CheckCircle2 size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}
                      {isActive ? t('admin_gyms_comparison.status_active') : normalizedStatus === 'INACTIVE' ? t('admin_gyms_comparison.status_inactive') : branch.status}
                    </span>
                  </td>
                );
              })}
            </tr>

            {(metricFilter === COMPARISON_METRIC_FILTER.ALL || metricFilter === COMPARISON_METRIC_FILTER.FINANCIAL) && (
              <>
                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group bg-card">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                    {t('admin_gyms_comparison.row_revenue')}
                  </td>
                  {branches.map((branch) => (
                    <td key={branch.id} className="p-4 font-bold text-success-text text-base tabular-nums">
                      {formatCurrency(branch.revenue, branch.currencyCode)}
                    </td>
                  ))}
                </tr>

                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                    {t('admin_gyms_comparison.row_expenses')}
                  </td>
                  {branches.map((branch) => (
                    <td key={branch.id} className="p-4 font-medium text-danger-text tabular-nums">
                      {formatCurrency(branch.expenses, branch.currencyCode)}
                    </td>
                  ))}
                </tr>

                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group bg-floating">
                  <td className="max-md:static sticky start-0 bg-floating md:border-e md:border-border p-4 font-semibold text-text-primary">
                    {t('admin_gyms_comparison.row_net_profit')}
                  </td>
                  {branches.map((branch) => (
                    <td key={branch.id} className="p-4 font-bold text-text-primary tabular-nums">
                      {formatCurrency(branch.revenue - branch.expenses, branch.currencyCode)}
                    </td>
                  ))}
                </tr>

                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                    {t('admin_gyms_comparison.row_margin')}
                  </td>
                  {branches.map((branch) => {
                    const margin = Math.round(calculateComparisonMarginPercent(branch.revenue, branch.expenses));
                    return (
                      <td key={branch.id} className="p-4 font-bold text-text-primary tabular-nums">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-xs font-semibold ${
                            margin >= DEFAULT_PROFIT_MARGIN_HIGH_THRESHOLD
                              ? 'bg-success-bg text-success-text'
                              : 'bg-warning-bg text-warning-text'
                          }`}
                        >
                          {margin}%
                        </span>
                      </td>
                    );
                  })}
                </tr>
              </>
            )}

            {(metricFilter === COMPARISON_METRIC_FILTER.ALL || metricFilter === COMPARISON_METRIC_FILTER.OPERATIONS) && (
              <>
                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                    {t('admin_gyms_comparison.row_active_members')}
                  </td>
                  {branches.map((branch) => (
                    <td key={branch.id} className="p-4 font-bold text-text-primary tabular-nums">
                      {t(branch.studentsCount === 1 ? 'admin_gyms_comparison.kpi_members_value_one' : 'admin_gyms_comparison.kpi_members_value', { count: branch.studentsCount })}
                    </td>
                  ))}
                </tr>

                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                    {t('admin_gyms_comparison.row_staff')}
                  </td>
                  {branches.map((branch) => (
                    <td key={branch.id} className="p-4 text-text-primary">
                      {t('admin_gyms_comparison.unit_staff', { count: branch.staffCount })}
                    </td>
                  ))}
                </tr>

                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                    {t('admin_gyms_comparison.row_equipment')}
                  </td>
                  {branches.map((branch) => (
                    <td key={branch.id} className="p-4 text-text-primary">
                      {t('admin_gyms_comparison.unit_machines', { count: branch.equipmentCount })}
                    </td>
                  ))}
                </tr>

                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                    {t('admin_gyms_comparison.row_occupancy')}
                  </td>
                  {branches.map((branch) => {
                    const current = branch.currentOccupancy ?? 0;
                    const max = branch.maxCapacity ?? 100;
                    const pct = max > 0 ? Math.round((current / max) * 100) : 0;
                    return (
                      <td key={branch.id} className="p-4">
                        <div className="font-semibold text-text-primary">{current} / {max}</div>
                        <div className="text-xs text-secondary">{t('admin_gyms_comparison.unit_utilization', { pct })}</div>
                      </td>
                    );
                  })}
                </tr>

                <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border p-4 font-semibold text-secondary">
                    {t('admin_gyms_comparison.row_hours')}
                  </td>
                  {branches.map((branch) => (
                    <td key={branch.id} className="p-4 text-xs text-secondary">
                      {branch.openingTime && branch.closingTime
                        ? `${branch.openingTime} - ${branch.closingTime}`
                        : branch.openingTime || branch.closingTime || '—'}
                    </td>
                  ))}
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export const GymsComparisonTable = AdminGymsComparisonTable;
