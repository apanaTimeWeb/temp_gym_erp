'use client';
// RESPONSIBILITY: Route-level error boundary for account_security with non-technical copy and retry recovery.
import { useTranslations } from 'next-intl';

export default function TrainerAccountSecurityError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');
  return (
    <div role="alert" className="p-4 sm:p-6">
      <div className="rounded-2xl border border-danger bg-danger-bg p-6 text-danger-text space-y-3">
        <p className="font-semibold">{t('TEXT_UNABLE_TO_LOAD_YOUR_PROFILE')}</p>
        <button
          type="button"
          onClick={reset}
          className="h-11 min-h-11 inline-flex items-center justify-center rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {t('TEXT_RETRY')}
        </button>
      </div>
    </div>
  );
}
