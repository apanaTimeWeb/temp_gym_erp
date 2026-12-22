'use client';

import { useTranslations } from 'next-intl';

export default function StaffDirectoryMainLoading() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');

  return (
    <div className="p-4 sm:p-6 space-y-4" role="status" aria-live="polite">
      <p className="sr-only">{t('TEXT_STAFF_DIRECTORY_LOADING')}</p>
      <div className="h-24 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="h-20 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="h-80 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
    </div>
  );
}
