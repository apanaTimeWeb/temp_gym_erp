"use client";
// RESPONSIBILITY: Read-only modal for inspecting a Trainer Diet Library plan and opening assignment, copy, edit, duplicate, or delete request flows.
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, CopyPlus, Edit2, Trash2, Utensils, X, Zap } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureTooltip';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureDialogFocusTrap';
import { TrainerLibraryFormatNumber } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsFormatNumber';
import { displayValue } from '@/lib/display_value';
import type { TrainerLibraryDietModalProps } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsDietModalProps';
import type { TrainerLibraryDietPlan } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

function buildDietSummaryText(
  plan: TrainerLibraryDietPlan,
  locale: string,
  t: ReturnType<typeof useTranslations<'TRAINER_LIBRARY'>>,
): string {
  const goalLabel = plan.goal || t('TEXT_GENERAL_GOAL');
  const lines = [
    t('TEXT_SUMMARY_TITLE', { name: plan.name, goal: goalLabel }),
    t('TEXT_SUMMARY_TARGETS', {
      calories: TrainerLibraryFormatNumber(plan.calories ?? 0, locale),
      protein: TrainerLibraryFormatNumber(plan.protein ?? 0, locale),
      carbs: TrainerLibraryFormatNumber(plan.carbs ?? 0, locale),
      fats: TrainerLibraryFormatNumber(plan.fats ?? 0, locale),
    }),
  ];
  if (plan.description) lines.push(t('TEXT_SUMMARY_NOTES', { notes: plan.description }));
  if (plan.meals?.length) {
    lines.push('', t('TEXT_SUMMARY_MEAL_SCHEDULE'));
    plan.meals.forEach((meal, idx) => {
      if (typeof meal === 'string') {
        lines.push(`${idx + 1}. ${meal}`);
      } else {
        const mealTitle = meal.name ?? '';
        const mealTime = meal.time ? ` (${meal.time})` : '';
        const mealBody = meal.items || meal.description || '';
        lines.push(`${idx + 1}. ${mealTitle}${mealTime}: ${mealBody}`);
      }
    });
  }
  return lines.join('\n');
}

export default function TrainerLibraryDietModal({
  isOpen,
  plan,
  onClose,
  onAssign,
  onEdit,
  onDuplicate,
  onRequestDelete,
}: TrainerLibraryDietModalProps) {
  const t = useTranslations('TRAINER_LIBRARY');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);

  // Effect contract: clear copy confirmation timer if modal unmounts before auto-reset.
  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  useTrainerInfrastructureDialogFocusTrap({ isOpen: Boolean(isOpen && plan), dialogRef, onEscape: onClose });
  if (!isOpen || !plan) return null;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildDietSummaryText(plan, locale, t));
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser contexts.
    }
  };

  return (
    <div className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center p-3 sm:p-4 overflow-y-auto" role="presentation">
      <div
        ref={dialogRef}
        className="my-auto bg-overlay border border-border rounded-2xl shadow-dialog w-full max-w-lg max-h-dialog-desktop flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        role="dialog"
        aria-modal={true}
        aria-labelledby="trainer-diet-plan-title"
        tabIndex={-1}
      >
        <div className="sticky top-0 bg-overlay px-5 sm:px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2 shrink-0 z-10">
          <div className="min-w-0 flex-1">
            <TrainerInfrastructureTooltip content={plan.name}>
              <h3 id="trainer-diet-plan-title" className="text-lg font-bold text-text-primary truncate">{plan.name}</h3>
            </TrainerInfrastructureTooltip>
            <p className="text-xs text-text-secondary mt-0.5">{displayValue(plan.goal)} · {plan.isActive ? t('TEXT_ACTIVE') : t('TEXT_INACTIVE')}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onAssign && (
              <button
                type="button"
                onClick={onAssign}
                className="min-h-11 px-3.5 py-2 bg-primary text-on-primary rounded-xl text-xs sm:text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                data-testid="trainer_library-trainerlibrarydietmodal-button_1"
              >
                {t('TEXT_ASSIGN_TO_MEMBER')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('TEXT_CLOSE_DIET_PLAN')}
              className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-lg hover:bg-surface-hover text-text-secondary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="trainer_library-trainerlibrarydietmodal-button_2"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto custom-scrollbar flex-1 min-h-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-6 pb-0">
            {[
              [t('TEXT_CALORIES'), plan.calories == null ? displayValue(null) : `${TrainerLibraryFormatNumber(plan.calories, locale)} ${t('TEXT_KCAL')}`],
              [t('TEXT_PROTEIN'), plan.protein == null ? displayValue(null) : `${TrainerLibraryFormatNumber(plan.protein, locale)}${t('TEXT_G')}`],
              [t('TEXT_CARBOHYDRATES'), plan.carbs == null ? displayValue(null) : `${TrainerLibraryFormatNumber(plan.carbs, locale)}${t('TEXT_G')}`],
              [t('TEXT_FATS'), plan.fats == null ? displayValue(null) : `${TrainerLibraryFormatNumber(plan.fats, locale)}${t('TEXT_G')}`],
            ].map(([label, value]) => (
              <div key={label} className="bg-input rounded-xl p-3 text-center">
                <Zap size={18} className="mx-auto mb-1 text-warning-text" aria-hidden="true" strokeWidth={2} />
                <p className="text-xs text-text-secondary mb-1">{label}</p>
                <p className="text-sm font-bold text-text-primary">{value}</p>
              </div>
            ))}
          </div>

          <div className="p-6 space-y-4">
            {plan.description ? (
              <div>
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">{t('TEXT_DESCRIPTION')}</p>
                <p className="text-sm text-text-primary">{plan.description}</p>
              </div>
            ) : null}

            {plan.meals?.length ? (
              <div>
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  <Utensils size={18} className="inline me-1" strokeWidth={2} aria-hidden="true" />
                  {t('TEXT_MEAL_PLAN')}
                </p>
                <ul className="space-y-1.5">
                  {plan.meals.map((meal, index) => {
                    const mealLabel = typeof meal === 'string' ? meal : (meal.name ?? '');
                    return (
                    <li
                      key={`${mealLabel}-${index}`}
                      className="flex items-start gap-2 text-sm text-text-primary"
                    >
                      <span className="shrink-0 mt-0.5 w-5 h-5 rounded-full bg-primary-subtle text-primary-text flex items-center justify-center text-xs font-bold">
                        {index + 1}
                      </span>
                      <div>
                        <span className="font-medium">{mealLabel}</span>
                        {typeof meal !== 'string' && meal.description ? (
                          <span className="block text-xs text-text-secondary">{meal.description}</span>
                        ) : null}
                      </div>
                    </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {plan.deletionRequested ? (
              <div className="rounded-xl bg-warning-bg border border-warning px-4 py-3 flex items-start gap-2.5" data-testid="trainer_library-trainer_library-diet-modal-warning-state-39-1">
                <AlertCircle size={18} strokeWidth={2} className="text-warning-text shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-warning-text font-bold">{t('TEXT_PENDING_DELETION_APPROVAL')}</p>
                  <p className="text-xs text-warning-text mt-0.5">
                    {t('TEXT_DELETION_REASON_PREFIX', { reason: plan.deletionReason || t('TEXT_DEFAULT_RETIREMENT_REASON') })}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-primary-subtle border border-border px-4 py-2.5" data-testid="trainer_library-trainer_library-diet-modal-warning-state-39-1">
                <p className="text-xs text-text-secondary font-medium">{t('TEXT_DIET_PLAN_CUSTOMIZABLE_NOTE')}</p>
              </div>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 bg-overlay border-t border-border px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2.5 shrink-0 z-10">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="min-h-11 px-3.5 py-2 border border-border rounded-xl text-xs sm:text-sm font-semibold text-text-primary hover:bg-surface-hover flex items-center gap-1.5 cursor-pointer"
              data-testid="trainer_library-trainerlibrarydietmodal-button-copy"
            >
              {copied ? <Check size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" /> : <Copy size={18} strokeWidth={2} aria-hidden="true" />}
              {copied ? t('TEXT_COPIED') : t('TEXT_COPY_DIET_SUMMARY')}
            </button>
            {onDuplicate && (
              <button
                type="button"
                onClick={onDuplicate}
                className="min-h-11 px-3.5 py-2 border border-border bg-info-bg text-info-text hover:bg-surface-hover rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                data-testid="trainer_library-trainerlibrarydietmodal-button-duplicate"
              >
                <CopyPlus size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('TEXT_DUPLICATE_DIET_PLAN')}</span>
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="min-h-11 px-3.5 py-2 border border-border rounded-xl text-xs sm:text-sm font-semibold text-primary-text hover:bg-primary-subtle flex items-center gap-1.5 cursor-pointer"
                data-testid="trainer_library-trainerlibrarydietmodal-button-edit"
              >
                <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('TEXT_EDIT_PLAN')}</span>
              </button>
            )}
            {onRequestDelete && !plan.deletionRequested && (
              <button
                type="button"
                onClick={onRequestDelete}
                className="min-h-11 px-3.5 py-2 border border-danger text-danger-text hover:bg-danger-bg rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                data-testid="trainer_library-trainerlibrarydietmodal-button-request-delete"
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('TEXT_REQUEST_DELETION')}</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-2 border border-border rounded-xl text-xs sm:text-sm font-medium text-text-secondary hover:bg-surface-hover cursor-pointer"
            data-testid="trainer_library-trainerlibrarydietmodal-button_3"
          >
            {t('TEXT_CLOSE')}
          </button>
        </div>
      </div>
    </div>
  );
}
