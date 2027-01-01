// RESPONSIBILITY: Renders a responsive mobile card (<768px) for one Tenant Health score record.
'use client';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import SuperadminAnalyticsReportsProgressBar from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/reports_center_states_and_feedback/SuperadminAnalyticsReportsHealthProgressBar';
import {
  getScoreFillClass,
  getTicketToneClass,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/reports_center_tabs/SuperadminAnalyticsReportsHealthRow';
import {
  GRADE_STYLES,
  PAYMENT_HEALTH_STYLES,
  SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/constants/superadmin_analytics_reports_health.constants';
import { formatSuperadminAnalyticsReportsHealthDate } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthFormatDate';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthNumberFormatter';

import type { SuperadminAnalyticsReportsHealthRowProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/types/superadmin_analytics_reports_health_tab.types';

export function SuperadminAnalyticsReportsHealthMobileCard({
  row,
  locale,
}: SuperadminAnalyticsReportsHealthRowProps) {
  const t = useTranslations('superadmin_analytics_reports');

  return (
    <article className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-text-primary">{displayValue(row.gymName)}</h3>
          <p className="mt-0.5 text-xs text-text-secondary">{displayValue(row.plan)}</p>
        </div>
        <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${GRADE_STYLES[row.grade] ?? ''}`}>
          {displayValue(row.grade)}
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-text-secondary">{t('ui.health_score')}</span>
          <span className="font-semibold text-text-primary tabular-nums">{formatNumber(row.score, locale)}</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-input">
          <SuperadminAnalyticsReportsProgressBar value={row.score} fillClassName={getScoreFillClass(row.score)} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-text-secondary">{t('ui.health_payment')}</dt>
          <dd className={`mt-0.5 flex items-center gap-1 font-medium ${PAYMENT_HEALTH_STYLES[row.paymentHealth] ?? ''}`}>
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
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">{t('ui.health_members')}</dt>
          <dd className="mt-0.5 font-medium text-text-primary tabular-nums">{formatNumber(row.memberCount, locale)}</dd>
        </div>
        <div>
          <dt className="text-text-secondary">{t('ui.health_feature_use')}</dt>
          <dd className="mt-0.5 font-medium text-text-primary tabular-nums">
            {formatNumber(row.featureUsage, locale)}
            {t('ui.text_0bcef9c4')}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">{t('ui.health_tickets')}</dt>
          <dd className={`mt-0.5 tabular-nums ${getTicketToneClass(row.supportTickets)}`}>
            {formatNumber(row.supportTickets, locale)}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-text-secondary">{t('ui.health_last_login')}</dt>
          <dd className="mt-0.5 font-medium text-text-primary">
            {formatSuperadminAnalyticsReportsHealthDate(row.lastLogin, locale)}
          </dd>
        </div>
      </dl>
    </article>
  );
}
