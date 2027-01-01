"use client";
// RESPONSIBILITY: Renders one workout-plan card with isolated edit/delete actions and localized metadata labels.
// DATA FLOW: Parent query result → supplied plan props → edit/delete callbacks; parent owns server state and mutation lifecycle.
import { Dumbbell, Edit2, Eye, Trash2, Loader2, UserPlus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';
import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansTrainerInfrastructureTooltip';
import { TRAINER_WORKOUT_DIFFICULTY_STYLES } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/TrainerCoachingWorkoutPlansConstants';
import { TrainerWorkoutFormatNumber } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/utils/TrainerCoachingWorkoutPlansDisplayFormatters';
import type { TrainerWorkoutPlanCardProps } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansPlanCardProps';

/** Renders a focused card representation for the workout feature using semantic surfaces and responsive interaction patterns. */
export default function TrainerWorkoutPlanCard({
  plan,
  onView,
  onEdit,
  onDelete,
  onAssign,
  deleting,
}: TrainerWorkoutPlanCardProps) {
  const locale = useLocale();
  const t = useTranslations('TRAINER_WORKOUT');
  const rawTags = plan.tags as unknown;
  const tags: string[] = Array.isArray(rawTags)
    ? (rawTags as string[])
    : typeof rawTags === 'string'
      ? rawTags.split(',').map((tag: string) => tag.trim()).filter(Boolean)
      : [];

  return (
    <article className="border border-border rounded-2xl p-4 hover:border-border-focus hover:shadow-card motion-safe:transition-all bg-card flex flex-col h-full">
      <div className="flex items-start justify-between mb-3 gap-3">
        <div className="min-w-10 min-h-10 border border-border bg-info-bg rounded-xl flex items-center justify-center shrink-0" data-testid="trainer_workout-plan-card-info-state-33-1">
          <Dumbbell size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />
        </div>
        <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${TRAINER_WORKOUT_DIFFICULTY_STYLES[plan.level as keyof typeof TRAINER_WORKOUT_DIFFICULTY_STYLES] ?? 'bg-input text-text-secondary'}`}>
          {displayValue(plan.level)}
        </span>
      </div>

      <div className="flex items-start justify-between gap-2 mb-3">
        <TrainerInfrastructureTooltip content={String(displayValue(plan.name))}>
          <h3 className="font-semibold text-text-primary truncate min-w-0">{displayValue(plan.name)}</h3>
        </TrainerInfrastructureTooltip>
        <div className="flex gap-1 shrink-0">
          {onView && (
            <button
              type="button"
              onClick={onView}
              aria-label={t('TEXT_WP_VIEW_PLAN_ARIA', { name: plan.name })}
              title={t('TEXT_WP_VIEW_PLAN_TITLE')}
              className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 border border-border bg-info-bg text-info-text hover:bg-info hover:text-on-info rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="trainer_workout-trainerworkoutplancard-button_view"
            >
              <Eye size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
          {onAssign && (
            <button
              type="button"
              onClick={onAssign}
              aria-label={t('TEXT_WP_ASSIGN_PLAN_ARIA', { name: plan.name })}
              title={t('TEXT_WP_ASSIGN_PLAN_TITLE')}
              className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 border border-border bg-success-bg text-success-text hover:bg-surface-hover rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="trainer_workout-trainerworkoutplancard-button_assign"
            >
              <UserPlus size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onEdit}
            aria-label={t('TEXT_EDIT_WORKOUT_PLAN_ARIA', { name: plan.name })}
            title={t('TEXT_EDIT_WORKOUT_PLAN_ARIA', { name: plan.name })}
            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 border border-border bg-warning-bg text-warning-text hover:bg-surface-hover rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_workout-trainerworkoutplancard-button_1"
          >
            <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            aria-label={t('TEXT_DELETE_WORKOUT_PLAN_ARIA', { name: plan.name })}
            title={t('TEXT_DELETE_WORKOUT_PLAN_ARIA', { name: plan.name })}
            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 border border-border bg-danger-bg text-danger-text hover:bg-surface-hover rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
            data-testid="trainer_workout-trainerworkoutplancard-button_2"
          >
            {deleting ? (
              <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" strokeWidth={2} />
            ) : (
              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3">
        {[
          [t('TEXT_DAYS'), plan.days],
          [t('TEXT_EXERCISES'), plan.exercises],
          [t('TEXT_DURATION'), plan.duration],
        ].map(([label, value]) => (
          <div key={String(label)} className="bg-input rounded-lg p-2 text-center border border-border">
            <p className="text-sm font-bold text-text-primary truncate tabular-nums">
              {typeof value === 'number' ? TrainerWorkoutFormatNumber(value, locale) : displayValue(value as string | null)}
            </p>
            <p className="text-xs text-text-secondary truncate">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1 mb-3">
        {tags.map((tag) => (
          <span key={String(tag).trim()} className="text-xs bg-input text-text-secondary px-2 py-0.5 rounded-full">
            {String(tag).trim()}
          </span>
        ))}
      </div>

      <p className="mt-auto text-xs text-text-secondary">
        {t('TEXT_FOCUS')} <span className="font-medium text-text-primary">{displayValue(plan.focus)}</span>
      </p>
    </article>
  );
}
