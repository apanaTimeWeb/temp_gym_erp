'use client';
import { useTranslations } from 'next-intl';

export default function TrainerNotesError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('TRAINER_MEMBERS');
  return (
    <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-5 text-danger-text space-y-3">
      <p className="text-sm font-medium">{t('TEXT_GENERIC_REQUEST_ERROR')}</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {t('TEXT_RETRY')}
      </button>
    </div>
  );
}
