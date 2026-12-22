'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export default function ManagerReportsReferralsDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_REPORTS_REFERRALS_NAVIGATION');

  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      {children}
    </section>
  );
}
