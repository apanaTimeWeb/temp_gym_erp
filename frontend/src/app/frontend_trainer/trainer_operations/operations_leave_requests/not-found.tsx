"use client";
// RESPONSIBILITY: Branded not-found boundary for operations_leave_requests linking to the dashboard via url_config.
import { SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/config/trainer_operations_leave_requests.url_config';

export default function OperationsLeaveRequestsNotFound() {
  const t = useTranslations('TRAINER_SCHEDULE');

  return (
    <div className="flex flex-col items-center justify-center min-h-96 p-8 text-center">
      <div className="bg-primary-subtle p-4 rounded-full mb-4">
        <SearchX size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
      </div>
      <h2 className="text-section-title font-bold text-text-primary mb-2">{t('TEXT_PAGE_NOT_FOUND')}</h2>
      <p className="text-text-secondary max-w-md mb-6">{t('TEXT_PAGE_NOT_FOUND_DESCRIPTION')}</p>
      <Link
        href={TRAINER_OPERATIONS_LEAVE_REQUESTS_ROUTES.DASHBOARD}
        className="min-h-11 inline-flex items-center justify-center px-6 py-2 bg-primary text-on-primary font-semibold rounded-lg hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {t('TEXT_RETURN_TO_DASHBOARD')}
      </Link>
    </div>
  );
}
