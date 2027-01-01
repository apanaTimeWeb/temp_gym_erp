// RESPONSIBILITY: Renders a single desktop Tenant Health table row using semantic tokens and locale formatters.
'use client';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import SuperadminAnalyticsReportsProgressBar from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/reports_center_states_and_feedback/SuperadminAnalyticsReportsHealthProgressBar';
import {
  GRADE_STYLES,
  PAYMENT_HEALTH_STYLES,
  SCORE_EXCELLENT_THRESHOLD,
  SCORE_GOOD_THRESHOLD,
  SCORE_WARNING_THRESHOLD,
  SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES,
  TICKET_DANGER_THRESHOLD,
  TICKET_WARNING_THRESHOLD,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/constants/superadmin_analytics_reports_health.constants';
import { formatSuperadminAnalyticsReportsHealthDate } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthFormatDate';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthNumberFormatter';

import type { SuperadminAnalyticsReportsHealthRowProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/types/superadmin_analytics_reports_health_tab.types';

export function getScoreFillClass(score: number): string {
  if (score >= SCORE_EXCELLENT_THRESHOLD) return 'fill-success';
  if (score >= SCORE_GOOD_THRESHOLD) return 'fill-primary';
  if (score >= SCORE_WARNING_THRESHOLD) return 'fill-warning';
  return 'fill-danger';
}

export function getTicketToneClass(count: number): string {
  if (count > TICKET_DANGER_THRESHOLD) return 'text-danger-text font-semibold';
  if (count > TICKET_WARNING_THRESHOLD) return 'text-warning-text font-semibold';
  return 'text-text-secondary font-medium';
}

export function SuperadminAnalyticsReportsHealthRow({
  row,
  locale,
}: SuperadminAnalyticsReportsHealthRowProps) {
  const t = useTranslations('superadmin_analytics_reports');

  return (
    <tr className="group hover:bg-surface-hover motion-safe:transition-colors">
      <th
        scope="row"
        className="sticky start-0 z-10 border-e border-border bg-card px-4 py-3 text-start font-medium text-text-primary group-hover:bg-surface-hover motion-safe:transition-colors"
      >
        {displayValue(row.gymName)}
      </th>
      <td className="px-4 py-3 text-xs text-text-secondary">{displayValue(row.plan)}</td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="h-2 w-16 overflow-hidden rounded-full bg-input">
            <SuperadminAnalyticsReportsProgressBar value={row.score} fillClassName={getScoreFillClass(row.score)} />
          </div>
          <span className="text-xs font-medium text-text-primary tabular-nums">{formatNumber(row.score, locale)}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${GRADE_STYLES[row.grade] ?? ''}`}>
          {displayValue(row.grade)}
        </span>
      </td>
      <td className="px-4 py-3 text-text-secondary tabular-nums">{formatNumber(row.memberCount, locale)}</td>
      <td className="px-4 py-3 text-xs text-text-secondary">
        {formatSuperadminAnalyticsReportsHealthDate(row.lastLogin, locale)}
      </td>
      <td className="px-4 py-3">
        <div className={`flex items-center gap-1.5 text-xs font-medium ${PAYMENT_HEALTH_STYLES[row.paymentHealth] ?? ''}`}>
          {row.paymentHealth === SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.GOOD && (
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
          )}
          {row.paymentHealth === SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.AT_RISK && (
            <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
          )}
          {row.paymentHealth === SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.OVERDUE && (
            <XCircle size={18} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{t(`ui.payment_${row.paymentHealth.toLowerCase()}`)}</span>
        </div>
      </td>
      <td className="px-4 py-3 text-text-secondary tabular-nums">
        {formatNumber(row.featureUsage, locale)}
        {t('ui.text_0bcef9c4')}
      </td>
      <td className="px-4 py-3 tabular-nums">
        <span className={`text-xs ${getTicketToneClass(row.supportTickets)}`}>
          {formatNumber(row.supportTickets, locale)}
        </span>
      </td>
    </tr>
  );
}
