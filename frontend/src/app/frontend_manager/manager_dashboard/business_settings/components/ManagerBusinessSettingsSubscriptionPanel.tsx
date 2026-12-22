// RESPONSIBILITY: Renders the read-only SaaS license and module entitlement overview inside Manager Business Settings.
'use client';

import { CheckCircle2, Info, ShieldCheck, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';

const SUBSCRIPTION_ENTITLEMENT_KEYS = [
  'TEXT_SUBSCRIPTION_ENTITLEMENT_WHATSAPP',
  'TEXT_SUBSCRIPTION_ENTITLEMENT_BIOMETRIC',
  'TEXT_SUBSCRIPTION_ENTITLEMENT_POS',
  'TEXT_SUBSCRIPTION_ENTITLEMENT_PORTAL',
  'TEXT_SUBSCRIPTION_ENTITLEMENT_PT',
  'TEXT_SUBSCRIPTION_ENTITLEMENT_LIBRARY',
] as const;

export default function ManagerBusinessSettingsSubscriptionPanel() {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');

  return (
    <section
      data-testid="manager_settings-managersettingsmain-tabpanel-subscription"
      id="manager-settings-panel-subscription"
      role="tabpanel"
      aria-labelledby="manager-settings-tab-subscription"
      className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-text-primary">{t('TEXT_SUBSCRIPTION_TITLE')}</h2>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_SUBSCRIPTION_SUBTITLE')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-success-bg text-success-text border border-success rounded-lg text-xs font-semibold">
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_SUBSCRIPTION_ACTIVE')}</span>
          </span>
          <span className="px-3 py-1 bg-primary-subtle text-primary-text border border-border rounded-lg text-xs font-bold">
            {t('TEXT_SUBSCRIPTION_TIER')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="p-4 bg-input rounded-xl border border-border space-y-3">
          <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">{t('TEXT_SUBSCRIPTION_SPECS')}</h3>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-text-secondary">{t('TEXT_SUBSCRIPTION_PLAN_LABEL')}</dt>
              <dd className="font-semibold text-text-primary text-end">{t('TEXT_SUBSCRIPTION_PLAN_VALUE')}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-secondary">{t('TEXT_SUBSCRIPTION_CYCLE_LABEL')}</dt>
              <dd className="font-semibold text-text-primary text-end">{t('TEXT_SUBSCRIPTION_CYCLE_VALUE')}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-secondary">{t('TEXT_SUBSCRIPTION_SLA_LABEL')}</dt>
              <dd className="font-semibold text-success-text text-end">{t('TEXT_SUBSCRIPTION_SLA_VALUE')}</dd>
            </div>
          </dl>
        </div>

        <div className="p-4 bg-input rounded-xl border border-border space-y-3">
          <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">{t('TEXT_SUBSCRIPTION_MODULES_TITLE')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {SUBSCRIPTION_ENTITLEMENT_KEYS.map((key) => (
              <div key={key} className="flex items-center gap-1.5 text-text-primary">
                <Zap size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                <span>{t(key)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-start gap-2.5 rounded-xl border border-warning bg-warning-bg px-4 py-3 text-xs text-text-primary" role="note" data-testid="manager_settings-subscription-static-notice">
        <Info size={18} strokeWidth={2} className="text-warning-text shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-warning-text">{t('TEXT_SUBSCRIPTION_STATIC_NOTICE')}</p>
      </div>
    </section>
  );
}
