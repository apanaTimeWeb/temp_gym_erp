// RESPONSIBILITY: Renders a single desktop Revenue table row with locale-aware currency and numeric formatting.
'use client';
import { useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import { formatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterFormatCurrency';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterNumberFormatter';

import type { SuperadminAnalyticsReportsRevenueRowProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/types/superadmin_analytics_reports_center_tab.types';

export function SuperadminAnalyticsReportsCenterRevenueRow({
  row,
  currency,
  locale,
}: SuperadminAnalyticsReportsRevenueRowProps) {
  const t = useTranslations('superadmin_analytics_reports');

  return (
    <tr className="group hover:bg-surface-hover motion-safe:transition-colors">
      <th
        scope="row"
        className="sticky start-0 z-10 border-e border-border bg-card px-4 py-3 text-start font-medium text-text-primary group-hover:bg-surface-hover motion-safe:transition-colors"
      >
        {displayValue(row.month)}
      </th>
      <td className="px-4 py-3 text-text-primary tabular-nums">{formatCurrency(row.mrr, currency, locale)}</td>
      <td className="px-4 py-3 text-success-text tabular-nums">
        {t('ui.text_26b17225')}
        {formatCurrency(row.newRevenue, currency, locale)}
      </td>
      <td className="px-4 py-3 text-danger-text tabular-nums">
        {t('ui.text_336d5ebc')}
        {formatCurrency(row.cancelledRevenue, currency, locale)}
      </td>
      <td className="px-4 py-3 font-semibold text-text-primary tabular-nums">
        {formatCurrency(row.netRevenue, currency, locale)}
      </td>
      <td className="px-4 py-3 text-text-secondary tabular-nums">{formatNumber(row.tenantCount, locale)}</td>
    </tr>
  );
}
