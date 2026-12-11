'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export default function ManagerStaffHrDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_STAFF_HR_NAVIGATION');

  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      {children}
    </section>
  );
}
