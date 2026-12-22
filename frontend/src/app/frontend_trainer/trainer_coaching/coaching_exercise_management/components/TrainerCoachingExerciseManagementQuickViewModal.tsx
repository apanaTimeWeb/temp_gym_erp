"use client";
// RESPONSIBILITY: Centered quick-view modal showing full exercise metadata, target muscles, instructions, and media link.
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Activity, Dumbbell, Edit2, ExternalLink, FileText, Layers, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { TRAINER_WORKOUT_DIFFICULTY_STYLES } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/TrainerCoachingExerciseManagementConstants';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/TrainerCoachingExerciseManagementuseTrainerInfrastructureDialogFocusTrap';
import { isSafeHttpUrl } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementUrlSafety';
import { displayValue } from '@/lib/display_value';
import type { TrainerCoachingExerciseManagementQuickViewModalProps } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementQuickViewModalProps';

export default function TrainerCoachingExerciseManagementQuickViewModal({
  exercise,
  onClose,
  onEdit,
}: TrainerCoachingExerciseManagementQuickViewModalProps) {
  const t = useTranslations('TRAINER_WORKOUT');
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerInfrastructureDialogFocusTrap({
    isOpen: Boolean(exercise) && typeof document !== 'undefined',
    dialogRef,
    onEscape: onClose,
  });

  if (!exercise || typeof document === 'undefined') return null;

  const muscles = Array.isArray(exercise.muscleGroup)
    ? exercise.muscleGroup.join(', ')
    : displayValue(exercise.muscleGroup);
  const safeVideoUrl = isSafeHttpUrl(exercise.videoUrl) ? exercise.videoUrl : null;

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6"
      data-testid="trainer_workout-exercise-quick-view-overlay"
    >
      <div
        className="fixed inset-0 bg-overlay-backdrop motion-safe:transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trainer-exercise-quick-view-title"
        className="relative z-10 w-full max-w-xl max-h-dialog-desktop overflow-y-auto rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="trainer_workout-exercise-quick-view-modal"
      >
        <span aria-hidden="true" className="pointer-events-none block h-0.5 w-full bg-info" />
        <div className="p-5 sm:p-6 border-b border-border flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-info-bg border border-border text-info-text flex items-center justify-center shrink-0">
              <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="trainer-exercise-quick-view-title" className="text-section-title font-extrabold text-text-primary truncate">
                  {displayValue(exercise.name)}
                </h2>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${TRAINER_WORKOUT_DIFFICULTY_STYLES[exercise.difficulty as keyof typeof TRAINER_WORKOUT_DIFFICULTY_STYLES] ?? 'bg-input text-text-secondary'}`}>
                  {displayValue(exercise.difficulty)}
                </span>
              </div>
              <p className="text-xs text-text-secondary font-mono mt-1">{t('TEXT_EXERCISE_ID_PREFIX', { id: exercise.id })}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-11 min-h-11 rounded-xl border border-border bg-input text-text-secondary hover:text-text-primary flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={t('TEXT_CLOSE_EXERCISE_MODAL')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-input p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Activity size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" /> {t('TEXT_PRIMARY_MUSCLE')}
              </p>
              <p className="mt-1 font-semibold text-text-primary">{muscles}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Layers size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" /> {t('TEXT_EQUIPMENT')} &amp; {t('TEXT_CATEGORY')}
              </p>
              <p className="mt-1 font-semibold text-text-primary">
                {displayValue(exercise.equipment)} · {displayValue(exercise.category)}
              </p>
            </div>
          </div>

          {(exercise.sets != null || exercise.reps || exercise.duration) && (
            <div className="rounded-xl border border-border bg-input p-3.5 flex flex-wrap gap-5">
              {exercise.sets != null && <div><span className="text-xs text-text-secondary uppercase block">{t('TEXT_SETS')}</span><span className="font-bold text-text-primary">{exercise.sets}</span></div>}
              {exercise.reps && <div><span className="text-xs text-text-secondary uppercase block">{t('TEXT_REPS')}</span><span className="font-bold text-text-primary">{exercise.reps}</span></div>}
              {exercise.duration && <div><span className="text-xs text-text-secondary uppercase block">{t('TEXT_DURATION')}</span><span className="font-bold text-text-primary">{exercise.duration}</span></div>}
            </div>
          )}

          <div className="rounded-xl border border-border bg-input p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1.5">
              <FileText size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" /> {t('TEXT_COACHING_INSTRUCTIONS_LABEL')}
            </p>
            <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
              {exercise.instructions || exercise.description || t('TEXT_NO_INSTRUCTIONS_PROVIDED')}
            </p>
          </div>

          {safeVideoUrl && (
            <a
              href={safeVideoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-11 inline-flex items-center gap-2 text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
            >
              <ExternalLink size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_OPEN_DEMONSTRATION_VIDEO')}
            </a>
          )}
        </div>

        <div className="p-4 sm:px-6 border-t border-border bg-overlay flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 rounded-xl border border-border bg-input text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
          >
            {t('TEXT_CANCEL')}
          </button>
          <button
            type="button"
            onClick={() => {
              const id = exercise.id;
              onClose();
              onEdit(id);
            }}
            className="min-h-11 inline-flex items-center gap-1.5 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover cursor-pointer"
          >
            <Edit2 size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_EDIT_EXERCISE')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
