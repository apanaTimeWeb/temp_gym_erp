'use client';
// RESPONSIBILITY: Renders footer completion action and cancel control inside LiveWorkoutModal.
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface TrainerCoachingSessionsLiveWorkoutFooterProps {
  isSaving: boolean;
  onClose: () => void;
  onComplete: () => void;
}

export function TrainerCoachingSessionsLiveWorkoutFooter({
  isSaving,
  onClose,
  onComplete,
}: TrainerCoachingSessionsLiveWorkoutFooterProps) {
  const t = useTranslations('TRAINER_SESSIONS');

  return (
    <div className="p-4 border-t border-border bg-floating flex flex-col sm:flex-row items-center justify-between gap-3">
      <p className="text-xs text-text-secondary">{t('TEXT_CS_COMPLETE_HINT')}</p>
      <div className="flex items-center gap-3 w-full sm:w-auto">
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          className="min-h-11 flex-1 sm:flex-initial px-4 py-2 border border-border text-text-secondary hover:text-primary-text rounded-xl text-sm font-semibold hover:bg-input motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
        >
          {t('TEXT_CANCEL')}
        </button>
        <button
          type="button"
          onClick={onComplete}
          disabled={isSaving}
          className="min-h-11 flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2 bg-success text-on-success rounded-xl text-sm font-bold hover:brightness-110 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm disabled:opacity-50 cursor-pointer"
          data-testid="complete-live-workout-button"
        >
          {isSaving ? (
            <>
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /> {t('TEXT_CS_COMPLETING')}
            </>
          ) : (
            <>
              <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_CS_COMPLETE_WORKOUT')}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
