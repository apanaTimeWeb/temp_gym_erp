'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export default function ManagerFinanceExpensesDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_FINANCE_EXPENSES_NAVIGATION');

  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      {children}
    </section>
  );
}
