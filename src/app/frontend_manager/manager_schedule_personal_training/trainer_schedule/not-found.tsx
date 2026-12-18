// RESPONSIBILITY: Renders the manager_schedule route boundary (async) and delegates feature behavior to module-owned components/hooks; it does not own transport logic.
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { MANAGER_TRAINER_SCHEDULE_ROUTES } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/config/manager_trainer_schedule.url_config';

/** @description Renders the manager_schedule not-found boundary cleanly using Next.js Link navigation. */
export default async function NotFound() {
  const t = await getTranslations('MANAGER_TRAINER_SCHEDULE');
  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center p-8 text-center">
      <h2 className="text-4xl font-bold text-text-primary mb-4">404</h2>
      <h3 className="text-2xl font-semibold mb-2">{t('TEXT_404_TITLE')}</h3>
      <p className="text-text-secondary mb-8 max-w-md">{t('TEXT_404_DESCRIPTION')}</p>
      <Link
        data-testid="manager_schedule-not-found-home"
        href={MANAGER_TRAINER_SCHEDULE_ROUTES.UI.HOME}
        className="min-h-11 inline-flex items-center justify-center px-6 py-2.5 bg-primary text-on-primary rounded-xl font-semibold cursor-pointer hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {t('TEXT_404_RETURN')}
      </Link>
    </div>
  );
}
