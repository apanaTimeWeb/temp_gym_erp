"use client";
// RESPONSIBILITY: Renders accessible SVG comparison bar charts for revenue and active member counts across selected branches.
// DATA FLOW: Selected ComparisonBranch[] -> normalized SVG progress bars with semantic tokens.

import { useTranslations } from 'next-intl';
import { BarChart3 } from 'lucide-react';
import type { ComparisonBranch } from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

export interface AdminGymsComparisonChartsProps {
  branches: ComparisonBranch[];
  maxRevenue: number;
  maxMembers: number;
  formatCurrency: (val: number, currencyCode?: string) => string;
}

export type GymsComparisonChartsProps = AdminGymsComparisonChartsProps;

export function AdminGymsComparisonCharts({
  branches,
  maxRevenue,
  maxMembers,
  formatCurrency,
}: AdminGymsComparisonChartsProps) {
  const t = useTranslations();

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card space-y-4">
      <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
        <BarChart3 size={18} strokeWidth={2} className="text-primary" aria-hidden="true" />
        <span>{t('admin_gyms_comparison.chart_heading')}</span>
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
            {t('admin_gyms_comparison.chart_revenue_heading')}
          </div>
          {branches.map((branch) => {
            const pct = maxRevenue > 0 ? Math.min(100, Math.max(0, Math.round((branch.revenue / maxRevenue) * 100))) : 0;
            const formatted = formatCurrency(branch.revenue, branch.currencyCode);
            return (
              <div key={branch.id} className="space-y-1">
                <div className="flex justify-between gap-2 text-xs font-semibold">
                  <span className="text-text-primary truncate">{branch.name}</span>
                  <span className="text-success-text shrink-0 tabular-nums">{formatted}</span>
                </div>
                <svg
                  className="h-3 w-full overflow-hidden rounded-full bg-input"
                  role="img"
                  aria-label={`${branch.name}: ${formatted} (${pct}%)`}
                >
                  <rect x={0} y={0} width={`${pct}%`} height="100%" rx={6} className="fill-primary" />
                </svg>
              </div>
            );
          })}
        </div>

        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
            {t('admin_gyms_comparison.chart_members_heading')}
          </div>
          {branches.map((branch) => {
            const pct = maxMembers > 0 ? Math.min(100, Math.max(0, Math.round((branch.studentsCount / maxMembers) * 100))) : 0;
            const membersLabel = t(branch.studentsCount === 1 ? 'admin_gyms_comparison.kpi_members_value_one' : 'admin_gyms_comparison.kpi_members_value', { count: branch.studentsCount });
            return (
              <div key={branch.id} className="space-y-1">
                <div className="flex justify-between gap-2 text-xs font-semibold">
                  <span className="text-text-primary truncate">{branch.name}</span>
                  <span className="text-text-primary shrink-0 tabular-nums">{membersLabel}</span>
                </div>
                <svg
                  className="h-3 w-full overflow-hidden rounded-full bg-input"
                  role="img"
                  aria-label={`${branch.name}: ${membersLabel} (${pct}%)`}
                >
                  <rect x={0} y={0} width={`${pct}%`} height="100%" rx={6} className="fill-info" />
                </svg>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export const GymsComparisonCharts = AdminGymsComparisonCharts;
