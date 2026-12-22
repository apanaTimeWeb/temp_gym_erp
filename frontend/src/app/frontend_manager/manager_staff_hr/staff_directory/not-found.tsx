import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_ROUTES } from '@/app/frontend_manager/manager_staff_hr/staff_directory/config/manager_staff_hr_staff_directory.url_config';

export default async function StaffDirectoryMainNotFound() {
  const t = await getTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');

  return (
    <section className="m-4 sm:m-6 rounded-2xl border border-border bg-card p-6 text-center space-y-4 shadow-card">
      <h1 className="text-lg font-bold text-text-primary">{t('COPY_HR_WORKSPACE')}</h1>
      <p className="text-sm text-text-secondary">{t('TEXT_NO_STAFF')}</p>
      <div className="flex justify-center">
        <Link
          href={MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_ROUTES.PATHS.LEAF}
          className="min-h-11 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {t('COPY_HR_WORKSPACE')}
        </Link>
      </div>
    </section>
  );
}
