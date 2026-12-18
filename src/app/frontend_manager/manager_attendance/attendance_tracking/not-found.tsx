// RESPONSIBILITY: Renders the manager_attendance route not-found boundary.
import { getTranslations } from 'next-intl/server';
import { MANAGER_ATTENDANCE_TRACKING_ROUTES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/config/manager_attendance_tracking.url_config';

export default async function NotFound() {
  const t = await getTranslations('MANAGER_ATTENDANCE_TRACKING');
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-8 text-center">
      <h2 className="text-4xl font-bold text-text-primary mb-4">404</h2>
      <h3 className="text-2xl font-semibold text-text-primary mb-2">{t('TEXT_404_TITLE')}</h3>
      <p className="text-text-secondary mb-8 max-w-md">{t('TEXT_404_DESCRIPTION')}</p>
      <a
        data-testid="manager_attendance-not-found-home"
        href={MANAGER_ATTENDANCE_TRACKING_ROUTES.UI.HOME}
        className="min-h-11 min-w-11 inline-flex items-center justify-center px-6 py-2 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('TEXT_404_RETURN')}
      </a>
    </div>
  );
}
