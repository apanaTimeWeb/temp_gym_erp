// RESPONSIBILITY: Renders a single cancellation record row with masked defaults, localized links, and mobile labels.
'use client';

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

import { displayValue } from '@/lib/display_value';

import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/config/superadmin_analytics_reports_cancellations.url_config';
import { formatCurrency as SuperadminAnalyticsReportsFormatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/utils/SuperadminAnalyticsReportsCancellationsFormatCurrency';
import { formatSuperadminAnalyticsReportsCancellationDate } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/utils/SuperadminAnalyticsReportsCancellationsFormatDate';

import type { CancellationsRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/types/superadmin_analytics_reports_cancellations.types';

/** Renders one cancellation row with centralized cross-module links and WCAG contrast tokens. */
export function SuperadminAnalyticsReportsCancellationsTableRow({
  row,
  currency,
  headers,
}: {
  row: CancellationsRecord;
  currency: string;
  headers: readonly string[];
}) {
  const t = useTranslations('superadmin_analytics_reports');
  const locale = useLocale();
  const formattedDays = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(row.daysActive);

  return (
    <tr className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
      <td
        className="md:sticky md:start-0 md:z-10 bg-card group-hover:bg-surface-hover md:border-e border-border px-4 py-3 motion-safe:transition-colors motion-safe:duration-base"
        data-mobile-label={headers[0]}
      >
        <div className="min-w-0">
          <Link
            href={`${SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES.GYMS_DIRECTORY}?search=${encodeURIComponent(row.gymName)}`}
            className="font-medium text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded block"
            title={t('ui.a11y_view_gym', { name: row.gymName })}
          >
            {displayValue(row.gymName)}
          </Link>
          <p className="text-xs text-text-secondary">{displayValue(row.ownerName)}</p>
        </div>
      </td>

      <td className="px-4 py-3 text-text-secondary" data-mobile-label={headers[1]}>
        {row.plan ? (
          <Link
            href={`${SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES.BILLING_PLANS}?search=${encodeURIComponent(row.plan)}`}
            className="text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
            title={t('ui.a11y_view_plan', { plan: row.plan })}
          >
            {row.plan}
          </Link>
        ) : (
          displayValue(null)
        )}
      </td>

      <td className="px-4 py-3 text-text-secondary whitespace-nowrap" data-mobile-label={headers[2]}>
        {formatSuperadminAnalyticsReportsCancellationDate(row.cancelledAt, locale)}
      </td>

      <td className="px-4 py-3 text-text-secondary" data-mobile-label={headers[3]}>
        {displayValue(row.reason)}
      </td>

      <td
        className={`px-4 py-3 font-medium tabular-nums whitespace-nowrap ${
          row.mrr > 0 ? 'text-danger-text' : 'text-text-primary'
        }`}
        data-mobile-label={headers[4]}
      >
        {SuperadminAnalyticsReportsFormatCurrency(row.mrr, currency, locale)}
      </td>

      <td className="px-4 py-3 text-text-secondary tabular-nums whitespace-nowrap" data-mobile-label={headers[5]}>
        {formattedDays}
        {t('ui.d_8277e091')}
      </td>
    </tr>
  );
}
