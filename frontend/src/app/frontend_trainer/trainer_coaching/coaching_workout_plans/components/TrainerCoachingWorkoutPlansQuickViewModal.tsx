"use client";
import { useEffect, useRef, useState } from 'react';
import { Calendar, Check, Clock, Copy, CopyPlus, Dumbbell, Edit2, Layers, Target, UserPlus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';
import { TRAINER_WORKOUT_DIFFICULTY_STYLES } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/TrainerCoachingWorkoutPlansConstants';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureDialogFocusTrap';
import type { TrainerWorkoutWorkout } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansTypes';
import type { TrainerCoachingWorkoutPlansQuickViewModalProps } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansModalProps';

export default function TrainerCoachingWorkoutPlansQuickViewModal({ plan, onClose, onEdit, onAssign, onClone }: TrainerCoachingWorkoutPlansQuickViewModalProps) {
  const t = useTranslations('TRAINER_WORKOUT');
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useTrainerInfrastructureDialogFocusTrap({ isOpen: Boolean(plan), dialogRef, onEscape: onClose });

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  if (!plan) return null;

  const buildSummaryText = (target: TrainerWorkoutWorkout): string => {
    const lines = [
      t('TEXT_WP_SUMMARY_TITLE', { name: target.name }),
      t('TEXT_WP_SUMMARY_META', {
        level: target.level,
        days: target.days,
        duration: target.duration,
        focus: target.focus,
      }),
    ];
    if (target.goal) lines.push(t('TEXT_WP_SUMMARY_GOAL', { goal: target.goal }));
    if (target.instructions) lines.push(t('TEXT_WP_SUMMARY_INSTRUCTIONS', { instructions: target.instructions }));
    const exercises = target.workoutExercises ?? [];
    if (exercises.length > 0) {
      lines.push('', `${t('TEXT_EXERCISES')}:`);
      exercises.forEach((ex, i) => {
        const restSuffix = ex.restTime ? ` (${t('TEXT_WP_REST_UNIT', { rest: ex.restTime })})` : '';
        lines.push(`${i + 1}. [${ex.day || t('TEXT_WP_DAY_DEFAULT')}] ${ex.name} — ${ex.sets} ${t('TEXT_WP_SETS_UNIT')} × ${ex.reps} ${t('TEXT_WP_REPS_UNIT')}${restSuffix}`);
      });
    }
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText(plan));
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const tags = Array.isArray(plan.tags)
    ? plan.tags
    : typeof plan.tags === 'string'
      ? String(plan.tags).split(',').map((item) => item.trim()).filter(Boolean)
      : [];

  const exercisesList = plan.workoutExercises ?? [];
  const groupedDays = exercisesList.reduce<Record<string, typeof exercisesList>>((acc, ex) => {
    const dayKey = ex.day || t('TEXT_WP_DAY_DEFAULT');
    if (!acc[dayKey]) acc[dayKey] = [];
    acc[dayKey].push(ex);
    return acc;
  }, {});

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="workout-quick-view-title"
        className="my-auto w-full max-w-2xl rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog overflow-hidden max-h-dialog-desktop flex flex-col"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4 bg-overlay">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl border border-border bg-info-bg flex items-center justify-center text-info-text shrink-0" aria-hidden="true">
              <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="workout-quick-view-title" className="text-lg font-bold text-text-primary truncate">
                {displayValue(plan.name)}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${TRAINER_WORKOUT_DIFFICULTY_STYLES[plan.level as keyof typeof TRAINER_WORKOUT_DIFFICULTY_STYLES] ?? 'bg-input text-text-secondary'}`}>
                  {displayValue(plan.level)}
                </span>
                <span className="text-xs font-mono text-text-secondary">#{plan.id}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('TEXT_WP_CLOSE_DETAILS_ARIA')}
            className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-text-secondary hover:text-text-primary hover:bg-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs uppercase font-semibold text-text-secondary flex items-center gap-1">
                <Calendar size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_WP_DAYS_PER_WEEK_SHORT')}
              </p>
              <p className="mt-1 text-base font-bold text-text-primary tabular-nums">{displayValue(plan.days)}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs uppercase font-semibold text-text-secondary flex items-center gap-1">
                <Layers size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_EXERCISES')}
              </p>
              <p className="mt-1 text-base font-bold text-text-primary tabular-nums">{displayValue(plan.exercises)}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs uppercase font-semibold text-text-secondary flex items-center gap-1">
                <Clock size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_DURATION')}
              </p>
              <p className="mt-1 text-base font-bold text-text-primary">{displayValue(plan.duration)}</p>
            </div>
            <div className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs uppercase font-semibold text-text-secondary flex items-center gap-1">
                <Target size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_FOCUS')}
              </p>
              <p className="mt-1 text-base font-bold text-text-primary truncate">{displayValue(plan.focus)}</p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-card p-4 text-sm">
            <div>
              <dt className="text-xs font-semibold text-text-secondary uppercase">{t('TEXT_GOAL')}</dt>
              <dd className="mt-0.5 text-text-primary">{displayValue(plan.goal)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-text-secondary uppercase">{t('TEXT_ASSIGNED_TO_MEMBER_ID')}</dt>
              <dd className="mt-0.5 text-text-primary">{plan.assignedMemberId ? plan.assignedMemberId : t('TEXT_WP_GLOBAL_TEMPLATE')}</dd>
            </div>
            {(plan.startDate || plan.endDate) && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-text-secondary uppercase">{t('TEXT_WP_SCHEDULE_WINDOW')}</dt>
                <dd className="mt-0.5 text-text-primary">
                  {displayValue(plan.startDate)} → {displayValue(plan.endDate)}
                </dd>
              </div>
            )}
            {plan.instructions && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-text-secondary uppercase">{t('TEXT_WP_INSTRUCTIONS_COACHING')}</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-text-primary">{plan.instructions}</dd>
              </div>
            )}
          </dl>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span key={tag} className="text-xs bg-input border border-border text-text-secondary px-2.5 py-0.5 rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-text-primary">{t('TEXT_WP_EXERCISE_BREAKDOWN')}</h4>
            {exercisesList.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-xs text-text-secondary text-center">
                {t('TEXT_WP_NO_EXERCISES_LINKED')}
              </p>
            ) : (
              Object.entries(groupedDays).map(([dayName, dayExercises]) => (
                <div key={dayName} className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="border-b border-border bg-surface-highlight px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary-text">
                    {dayName} ({dayExercises.length})
                  </div>
                  <div className="divide-y divide-border">
                    {dayExercises.map((ex) => (
                      <div key={ex.exerciseId ?? `${dayName}-${ex.name}-${ex.sets}-${ex.reps}-${ex.sortOrder}`} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                        <span className="font-semibold text-text-primary">{ex.name}</span>
                        <div className="flex flex-wrap items-center gap-3 text-text-secondary">
                          <span><strong className="text-text-primary">{ex.sets}</strong> {t('TEXT_WP_SETS_UNIT')}</span>
                          <span>× <strong className="text-text-primary">{ex.reps}</strong> {t('TEXT_WP_REPS_UNIT')}</span>
                          {ex.weight ? <span>@ {ex.weight}</span> : null}
                          {ex.restTime ? <span className="px-2 py-0.5 rounded-md bg-input border border-border">{t('TEXT_WP_REST_UNIT', { rest: ex.restTime })}</span> : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border px-5 py-4 bg-overlay">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-input px-3.5 text-xs sm:text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="trainer_workout-quick-view-copy-summary"
            >
              {copied ? <Check size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" /> : <Copy size={18} strokeWidth={2} aria-hidden="true" />}
              {copied ? t('TEXT_WP_COPIED') : t('TEXT_WP_COPY_SUMMARY')}
            </button>
            {onClone && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onClone(plan);
                }}
                className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-primary-subtle px-3.5 text-xs sm:text-sm font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                data-testid="trainer_workout-quick-view-clone"
              >
                <CopyPlus size={18} strokeWidth={2} aria-hidden="true" />
                {t('TEXT_WP_CLONE_PLAN')}
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 ms-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-border bg-input px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('TEXT_WP_CLOSE')}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onAssign(plan);
              }}
              className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-info-bg px-4 text-sm font-semibold text-info-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <UserPlus size={18} strokeWidth={2} aria-hidden="true" />
              {t('TEXT_WP_ASSIGN_PLAN_BTN')}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(plan.id);
              }}
              className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
              {t('TEXT_WP_EDIT_PLAN')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
