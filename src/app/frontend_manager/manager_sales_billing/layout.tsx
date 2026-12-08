'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export default function ManagerSalesBillingDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_SALES_BILLING_NAVIGATION');

  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      {children}
    </section>
  );
}
