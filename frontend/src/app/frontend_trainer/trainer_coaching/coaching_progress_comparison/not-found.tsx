import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { TRAINER_COACHING_PROGRESS_COMPARISON_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/config/trainer_coaching_progress_comparison.url_config';

export default async function NotFound() {
  const t = await getTranslations('TRAINER_PROGRESS_TRACKING');
  return (
    <div role="status" className="space-y-4 p-6 text-text-secondary">
      <h1 className="text-text-primary font-bold">{t('TEXT_PAGE_NOT_FOUND')}</h1>
      <p>{t('TEXT_PAGE_NOT_FOUND_DESCRIPTION')}</p>
      <Link
        href={TRAINER_COACHING_PROGRESS_COMPARISON_ROUTES.LIST}
        className="min-h-11 inline-flex items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {t('TEXT_RETURN_TO_DASHBOARD')}
      </Link>
    </div>
  );
}
