"use client";
// RESPONSIBILITY: 404 Not Found fallback for gyms comparison route.

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { AlertCircle } from 'lucide-react';
import { ADMIN_GYMS_COMPARISON_ROUTES } from '@/app/frontend_admin/admin_gyms/gyms_comparison/config/admin_gyms_comparison.url_config';

export default function AdminGymsComparisonNotFound() {
  const t = useTranslations();

  return (
    <div className="min-h-96 flex flex-col items-center justify-center text-center p-6 bg-card rounded-2xl border border-border mt-4">
      <AlertCircle className="text-secondary mb-4" size={24} strokeWidth={2} aria-hidden="true" />
      <h2 className="text-lg font-bold text-text-primary mb-2">{t('admin_gyms_comparison.not_found_title')}</h2>
      <p className="text-sm text-secondary mb-6">{t('admin_gyms_comparison.not_found_description')}</p>
      <Link
        href={ADMIN_GYMS_COMPARISON_ROUTES.branchesDirectory}
        className="min-h-11 min-w-11 inline-flex items-center justify-center px-4 py-2 bg-primary text-on-primary rounded-lg hover:bg-primary-hover font-semibold text-sm motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('admin_gyms_comparison.not_found_return')}
      </Link>
    </div>
  );
}
