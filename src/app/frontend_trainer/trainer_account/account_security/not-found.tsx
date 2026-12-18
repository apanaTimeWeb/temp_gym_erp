// RESPONSIBILITY: Branded not-found boundary for account_security with recovery route link.
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { TRAINER_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';

export default async function TrainerAccountSecurityNotFound() {
  const t = await getTranslations('TRAINER_ACCOUNT_SECURITY');
  return (
    <div role="status" className="flex flex-col items-center justify-center min-h-96 p-6 text-center space-y-4">
      <h1 className="text-section-title font-bold text-text-primary">{t('TEXT_PAGE_NOT_FOUND')}</h1>
      <p className="text-sm text-text-secondary max-w-md">{t('TEXT_PAGE_NOT_FOUND_DESCRIPTION')}</p>
      <Link
        href={TRAINER_ACCOUNT_SECURITY_ROUTES.DASHBOARD}
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary hover:bg-primary-hover px-6 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
      >
        {t('TEXT_RETURN_TO_DASHBOARD')}
      </Link>
    </div>
  );
}
