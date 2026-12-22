'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/config/manager_communications_communications_churn_recovery.url_config';

export default function CommunicationsChurnRecoveryMainNotFound() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <section className="flex min-h-full items-center justify-center p-6 bg-page text-text-primary">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-6 text-center space-y-4 shadow-card">
        <h1 className="text-lg font-bold text-text-primary">{t('TEXT_404_TITLE')}</h1>
        <p className="text-sm text-text-secondary">{t('COPY_CHURN_NOT_FOUND')}</p>
        <Link
          href={MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES.UI.HOME}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('COPY_BACK_TO_CHURN_RECOVERY')}
        </Link>
      </div>
    </section>
  );
}
