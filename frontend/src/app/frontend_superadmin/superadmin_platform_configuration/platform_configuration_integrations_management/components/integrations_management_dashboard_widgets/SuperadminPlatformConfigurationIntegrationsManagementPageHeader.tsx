// RESPONSIBILITY: Renders/orchestrates SuperadminPlatformConfigurationIntegrationsPageHeader within its owning Superadmin feature module; no direct backend implementation.
'use client';
import { Plug } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function SuperadminPlatformConfigurationIntegrationsManagementPageHeader() {
  const t = useTranslations('superadmin_platform_configuration_integrations');
  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-page-title font-bold text-text-primary">{t('ui.integrations_developer_access_ea889ff')}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t('ui.platform_connection_health_webhook_delivery_and__6450d6e')}</p>
      </div>
      <span className="p-3 rounded-xl border border-border bg-primary-subtle text-primary-text shrink-0" aria-hidden="true">
        <Plug size={18} strokeWidth={2} />
      </span>
    </section>
  );
}
