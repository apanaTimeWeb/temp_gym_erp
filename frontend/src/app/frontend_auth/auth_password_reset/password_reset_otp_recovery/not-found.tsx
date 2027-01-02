import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { AUTH_PASSWORD_RESET_ROUTES } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/config/auth_password_reset.url_config';

export default async function AuthPasswordResetNotFound() {
  const t = await getTranslations('AUTH_PASSWORD_RESET');
  return (
    <main className="min-h-screen bg-page text-text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4">
        <h1 className="text-lg font-bold text-text-primary">{t('NOT_FOUND.TITLE')}</h1>
        <p className="text-sm text-secondary">{t('NOT_FOUND.DESCRIPTION')}</p>
        <Link
          href={AUTH_PASSWORD_RESET_ROUTES.LOGIN}
          className="inline-flex min-h-11 items-center justify-center px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors"
        >
          {t('ACTIONS.BACK_TO_LOGIN')}
        </Link>
      </div>
    </main>
  );
}
