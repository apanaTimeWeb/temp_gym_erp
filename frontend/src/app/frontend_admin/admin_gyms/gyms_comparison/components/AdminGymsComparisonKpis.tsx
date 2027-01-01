"use client";
// RESPONSIBILITY: Renders dynamic benchmarking highlight KPI cards derived strictly from fetched branches.
// DATA FLOW: Computed ComparisonBranchHighlights -> semantic token KPI cards with directory deep-links.

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Award, TrendingUp, Users, Building2 } from 'lucide-react';
import { ADMIN_GYMS_COMPARISON_ROUTES } from '@/app/frontend_admin/admin_gyms/gyms_comparison/config/admin_gyms_comparison.url_config';
import type { ComparisonBranchHighlights } from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

export interface AdminGymsComparisonKpisProps {
  highlights: ComparisonBranchHighlights;
  formatCurrency: (val: number, currencyCode?: string) => string;
}

export type GymsComparisonKpisProps = AdminGymsComparisonKpisProps;

export function AdminGymsComparisonKpis({ highlights, formatCurrency }: GymsComparisonKpisProps) {
  const t = useTranslations();

  if (!highlights.topRevenue || !highlights.mostEfficient || !highlights.topMembers || !highlights.capacityLeader) {
    return null;
  }

  const { topRevenue, mostEfficient, topMembers, capacityLeader } = highlights;

  return (
    <section
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      aria-label={t('admin_gyms_comparison.kpi_section_aria')}
    >
      <Link
        href={ADMIN_GYMS_COMPARISON_ROUTES.branchSearch(topRevenue.name)}
        className="block rounded-2xl border border-border hover:border-primary bg-card p-5 shadow-card motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('admin_gyms_comparison.kpi_top_revenue')}</span>
          <span className="p-2 rounded-xl bg-warning-bg text-warning-text"><Award size={18} strokeWidth={2} aria-hidden="true" /></span>
        </div>
        <div className="text-xl font-extrabold text-text-primary">{topRevenue.name}</div>
        <div className="mt-1 text-sm font-semibold text-success-text tabular-nums">
          {t('admin_gyms_comparison.kpi_per_month', { amount: formatCurrency(topRevenue.revenue, topRevenue.currencyCode) })}
        </div>
        <div className="mt-2 pt-2 border-t border-border text-xs text-secondary">{t('admin_gyms_comparison.kpi_top_revenue_sub')}</div>
      </Link>

      <Link
        href={ADMIN_GYMS_COMPARISON_ROUTES.branchSearch(mostEfficient.branch.name)}
        className="block rounded-2xl border border-border hover:border-primary bg-card p-5 shadow-card motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('admin_gyms_comparison.kpi_most_efficient')}</span>
          <span className="p-2 rounded-xl bg-success-bg text-success-text"><TrendingUp size={18} strokeWidth={2} aria-hidden="true" /></span>
        </div>
        <div className="text-xl font-extrabold text-text-primary">{mostEfficient.branch.name}</div>
        <div className="mt-1 text-sm font-semibold text-success-text tabular-nums">
          {t('admin_gyms_comparison.kpi_net_margin', { pct: mostEfficient.marginPct.toFixed(1) })}
        </div>
        <div className="mt-2 pt-2 border-t border-border text-xs text-secondary">
          {t('admin_gyms_comparison.kpi_net_profit_sub', { amount: formatCurrency(mostEfficient.netProfit, mostEfficient.branch.currencyCode) })}
        </div>
      </Link>

      <Link
        href={ADMIN_GYMS_COMPARISON_ROUTES.branchSearch(topMembers.name)}
        className="block rounded-2xl border border-border hover:border-primary bg-card p-5 shadow-card motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('admin_gyms_comparison.kpi_top_members')}</span>
          <span className="p-2 rounded-xl bg-primary-subtle text-primary"><Users size={18} strokeWidth={2} aria-hidden="true" /></span>
        </div>
        <div className="text-xl font-extrabold text-text-primary">{topMembers.name}</div>
        <div className="mt-1 text-sm font-semibold text-text-primary tabular-nums">
          {t(topMembers.studentsCount === 1 ? 'admin_gyms_comparison.kpi_members_value_one' : 'admin_gyms_comparison.kpi_members_value', { count: topMembers.studentsCount })}
        </div>
        <div className="mt-2 pt-2 border-t border-border text-xs text-secondary">{t('admin_gyms_comparison.kpi_top_members_sub')}</div>
      </Link>

      <Link
        href={ADMIN_GYMS_COMPARISON_ROUTES.branchSearch(capacityLeader.branch.name)}
        className="block rounded-2xl border border-border hover:border-primary bg-card p-5 shadow-card motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('admin_gyms_comparison.kpi_capacity_leader')}</span>
          <span className="p-2 rounded-xl bg-info-bg text-info-text"><Building2 size={18} strokeWidth={2} aria-hidden="true" /></span>
        </div>
        <div className="text-xl font-extrabold text-text-primary">{capacityLeader.branch.name}</div>
        <div className="mt-1 text-sm font-semibold text-text-primary tabular-nums">
          {t('admin_gyms_comparison.kpi_occupancy_value', { pct: capacityLeader.occupancyPct.toFixed(1) })}
        </div>
        <div className="mt-2 pt-2 border-t border-border text-xs text-secondary">
          {t('admin_gyms_comparison.kpi_utilization_sub', {
            current: capacityLeader.branch.currentOccupancy,
            max: capacityLeader.branch.maxCapacity,
          })}
        </div>
      </Link>
    </section>
  );
}

export const GymsComparisonKpis = AdminGymsComparisonKpis;
