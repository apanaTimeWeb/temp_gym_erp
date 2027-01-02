'use client';

import { useTranslations } from 'next-intl';

export interface AuthPasswordResetErrorProps {
  reset: () => void;
}

export default function AuthPasswordResetError({ reset }: AuthPasswordResetErrorProps) {
  const t = useTranslations('AUTH_PASSWORD_RESET');
  return (
    <main className="min-h-screen bg-page text-text-primary flex items-center justify-center p-4">
      <div role="alert" className="w-full max-w-md rounded-2xl border border-danger bg-card p-6 space-y-4">
        <h1 className="text-lg font-bold text-text-primary">{t('ROUTE_ERROR.TITLE')}</h1>
        <p className="text-sm text-secondary">{t('ROUTE_ERROR.DESCRIPTION')}</p>
        <button
          type="button"
          onClick={reset}
          className="min-h-11 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors"
        >
          {t('ACTIONS.RETRY')}
        </button>
      </div>
    </main>
  );
}
