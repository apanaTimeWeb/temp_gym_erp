'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export default function ManagerWorkoutDietLibraryDomainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MANAGER_WORKOUT_DIET_LIBRARY_NAVIGATION');
  return (
    <section aria-label={t('DOMAIN_LABEL')} className="min-h-full">
      {children}
    </section>
  );
}
