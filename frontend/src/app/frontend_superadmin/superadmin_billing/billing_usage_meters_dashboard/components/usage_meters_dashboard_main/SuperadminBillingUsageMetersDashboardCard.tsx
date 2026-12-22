// RESPONSIBILITY: Renders a single tenant usage-meter resource consumption card with accessible progress bars and cross-link navigation.
'use client';

import { Code2, HardDrive, Mail, MessageSquare, Send, Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import SuperadminBillingUsageMetersProgressBar from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/components/usage_meters_dashboard_states_and_feedback/SuperadminBillingUsageMetersDashboardProgressBar';
import { SUPERADMIN_BILLING_USAGE_METERS_DASHBOARD_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/config/superadmin_billing_usage_meters_dashboard.url_config';
import { formatSuperadminUsageMeterBillingDate } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/utils/SuperadminBillingUsageMetersDashboardDateFormatter';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/utils/SuperadminBillingUsageMetersDashboardNumberFormatter';
import { getProgressColor } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/utils/SuperadminBillingUsageMetersDashboardUtils';

import type { SuperadminBillingUsageMetersDashboardCardProps } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/types/superadmin_billing_usage_meters_dashboard.types';

/** Tenant resource consumption card displaying communication, API, storage, staff, and member quotas. */
export default function SuperadminBillingUsageMetersDashboardCard({
  meter,
  locale,
}: SuperadminBillingUsageMetersDashboardCardProps) {
  const t = useTranslations('superadmin_billing_usage_meters');
  const dbGb = meter.databaseGb || 0;
  const mediaGb = meter.mediaGb;
  const totalStorage = dbGb + mediaGb;
  const tenantDisplayName = displayValue(meter.tenantName);
  const formattedBillingDate = formatSuperadminUsageMeterBillingDate(
    meter.billingCycleEnd,
    locale,
    t('ui.date_unavailable'),
  );

  return (
    <article className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card hover:border-primary motion-safe:hover:-translate-y-0.5 motion-safe:transition-all motion-safe:duration-base">
      <h2 className="mb-4 truncate text-lg font-bold text-text-primary" title={tenantDisplayName}>
        <Link
          href={`${SUPERADMIN_BILLING_USAGE_METERS_DASHBOARD_ROUTES.CROSS_LINK_GYMS_DETAIL}/${encodeURIComponent(meter.tenantId)}`}
          className="inline-flex min-h-11 items-center rounded-sm hover:text-primary-text hover:underline motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          title={t('ui.view_gym_detail', { name: tenantDisplayName })}
        >
          {tenantDisplayName}
        </Link>
      </h2>

      <div className="space-y-5">
        <div>
          <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-text-secondary">
              <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
              {t('ui.total_sms_sent_1742d971')}
            </span>
            <span className="font-semibold text-text-primary">{formatNumber(meter.smsSent, locale)}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-input">
            <SuperadminBillingUsageMetersProgressBar
              value={meter.smsSent}
              limit={meter.smsLimit}
              fillClassName={getProgressColor(meter.smsSent, meter.smsLimit)}
            />
          </div>
          <p className="mt-1.5 text-xs text-text-secondary">
            {t('ui.limit_9917a4b3')} {formatNumber(meter.smsLimit, locale)}
          </p>
        </div>

        {meter.whatsappMessagesSent !== undefined ? (
          <div>
            <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-text-secondary">
                <Send size={18} strokeWidth={2} aria-hidden="true" />
                {t('ui.whatsapp_messages')}
              </span>
              <span className="font-semibold text-text-primary">
                {formatNumber(meter.whatsappMessagesSent, locale)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-input">
              <SuperadminBillingUsageMetersProgressBar
                value={meter.whatsappMessagesSent}
                limit={meter.whatsappLimit ?? 1}
                fillClassName={getProgressColor(meter.whatsappMessagesSent, meter.whatsappLimit ?? 1)}
              />
            </div>
            <p className="mt-1.5 text-xs text-text-secondary">
              {t('ui.limit_9917a4b3')} {formatNumber(meter.whatsappLimit ?? 0, locale)}
            </p>
          </div>
        ) : null}

        {meter.emailsSent !== undefined ? (
          <div>
            <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-text-secondary">
                <Mail size={18} strokeWidth={2} aria-hidden="true" />
                {t('ui.emails_sent')}
              </span>
              <span className="font-semibold text-text-primary">{formatNumber(meter.emailsSent, locale)}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-input">
              <SuperadminBillingUsageMetersProgressBar
                value={meter.emailsSent}
                limit={meter.emailLimit ?? 1}
                fillClassName={getProgressColor(meter.emailsSent, meter.emailLimit ?? 1)}
              />
            </div>
            <p className="mt-1.5 text-xs text-text-secondary">
              {t('ui.limit_9917a4b3')} {formatNumber(meter.emailLimit ?? 0, locale)}
            </p>
          </div>
        ) : null}

        {meter.apiCallsCount !== undefined ? (
          <div>
            <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-text-secondary">
                <Code2 size={18} strokeWidth={2} aria-hidden="true" />
                {t('ui.api_calls')}
              </span>
              <span className="font-semibold text-text-primary">{formatNumber(meter.apiCallsCount, locale)}</span>
            </div>
            {meter.apiCallsLimit !== undefined ? (
              <>
                <div className="h-2 w-full overflow-hidden rounded-full bg-input">
                  <SuperadminBillingUsageMetersProgressBar
                    value={meter.apiCallsCount}
                    limit={meter.apiCallsLimit}
                    fillClassName={getProgressColor(meter.apiCallsCount, meter.apiCallsLimit)}
                  />
                </div>
                <p className="mt-1.5 text-xs text-text-secondary">
                  {t('ui.limit_9917a4b3')} {formatNumber(meter.apiCallsLimit, locale)}
                </p>
              </>
            ) : null}
          </div>
        ) : null}

        <div>
          <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-text-secondary">
              <HardDrive size={18} strokeWidth={2} aria-hidden="true" />
              {t('ui.total_storage_gb_d4a44fab')}
            </span>
            <span className="font-semibold text-text-primary">
              {formatNumber(totalStorage, locale)} {t('ui.gb_79cba118')}
            </span>
          </div>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-input">
            <SuperadminBillingUsageMetersProgressBar
              value={dbGb}
              limit={meter.storageLimitGb}
              fillClassName="fill-primary"
              title={`${t('ui.database_storage')}: ${formatNumber(dbGb, locale)} ${t('ui.gb_79cba118')}`}
            />
            <SuperadminBillingUsageMetersProgressBar
              value={mediaGb}
              limit={meter.storageLimitGb}
              fillClassName="fill-warning"
              title={`${t('ui.binary_storage')}: ${formatNumber(mediaGb, locale)} ${t('ui.gb_79cba118')}`}
            />
          </div>
          <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-xs text-text-secondary">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
              <span>
                {t('ui.db_33ae9939')} {formatNumber(dbGb, locale)} {t('ui.gb_79cba118')}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
              <span>
                {t('ui.binary_beef6ec0')} {formatNumber(mediaGb, locale)} {t('ui.gb_79cba118')}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-border pt-2">
          <div>
            <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-text-secondary">
                <Users size={18} strokeWidth={2} aria-hidden="true" />
                {t('ui.members_ef53538a')}
              </span>
              <span className="font-semibold text-text-primary">
                {formatNumber(meter.activeMembers ?? 0, locale)}{' '}
                <span className="text-xs font-normal text-text-secondary">{t('ui.active_4d3d769b')}</span>{' '}
                {t('ui.text_6666cd76')} {formatNumber(meter.totalMembers ?? meter.activeMembers ?? 0, locale)}{' '}
                <span className="text-xs font-normal text-text-secondary">{t('ui.total_96b01412')}</span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-input">
              <SuperadminBillingUsageMetersProgressBar
                value={meter.activeMembers ?? 0}
                limit={meter.memberLimit ?? 1}
                fillClassName={getProgressColor(meter.activeMembers ?? 0, meter.memberLimit ?? 1)}
              />
            </div>
            <p className="mt-1.5 text-xs text-text-secondary">
              {t('ui.limit_9917a4b3')} {formatNumber(meter.memberLimit ?? 0, locale)}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-text-secondary">
                <Users size={18} strokeWidth={2} aria-hidden="true" />
                {t('ui.staff_8f7f9363')}
              </span>
              <span className="font-semibold text-text-primary">{formatNumber(meter.staffCount ?? 0, locale)}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-input">
              <SuperadminBillingUsageMetersProgressBar
                value={meter.staffCount ?? 0}
                limit={meter.staffLimit ?? 1}
                fillClassName={getProgressColor(meter.staffCount ?? 0, meter.staffLimit ?? 1)}
              />
            </div>
            <p className="mt-1.5 text-xs text-text-secondary">
              {t('ui.limit_9917a4b3')} {formatNumber(meter.staffLimit ?? 0, locale)}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-text-secondary">
        <span>{t('ui.billing_cycle_ends_949b51af')}</span>
        <span className="font-semibold text-text-primary">{formattedBillingDate}</span>
      </div>
    </article>
  );
}
