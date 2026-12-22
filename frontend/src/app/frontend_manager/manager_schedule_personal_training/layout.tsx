'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export default function ManagerSchedulePersonalTrainingDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_SCHEDULE_PERSONAL_TRAINING_NAVIGATION');

  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      {children}
    </section>
  );
}
