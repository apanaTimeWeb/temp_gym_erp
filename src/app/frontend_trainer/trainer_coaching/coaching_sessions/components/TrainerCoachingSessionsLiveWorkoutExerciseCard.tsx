"use client";
// RESPONSIBILITY: Exercise card and mobile/desktop set logger inside Live Workout Modal.
import { Check, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { LiveWorkoutExercise } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsTypes';

interface ExerciseCardProps {
  exercise: LiveWorkoutExercise;
  exIndex: number;
  onAddSet: (exerciseId: string) => void;
  onToggleSetCompleted: (exerciseId: string, setId: string) => void;
  onUpdateSetValue: (
    exerciseId: string,
    setId: string,
    field: 'actualWeightKg' | 'actualReps' | 'rpe',
    value: number
  ) => void;
  onRemoveSet: (exerciseId: string, setId: string) => void;
}

export function TrainerCoachingSessionsLiveWorkoutExerciseCard({
  exercise,
  exIndex,
  onAddSet,
  onToggleSetCompleted,
  onUpdateSetValue,
  onRemoveSet,
}: ExerciseCardProps) {
  const t = useTranslations('TRAINER_SESSIONS');

  return (
    <div className="bg-floating border border-border rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-lg bg-primary-subtle text-primary-text text-xs font-bold flex items-center justify-center shrink-0">
            {exIndex + 1}
          </span>
          <h3 className="font-bold text-text-primary text-base truncate">{exercise.name}</h3>
        </div>
        <button
          type="button"
          onClick={() => onAddSet(exercise.id)}
          className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded cursor-pointer"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_CS_ADD_SET')}
        </button>
      </div>

      {/* Sets Mobile Card Stack */}
      <div className="md:hidden space-y-2.5">
        {exercise.sets.map((set) => (
          <div
            key={set.id}
            className={`rounded-xl border border-border p-3 space-y-2.5 text-xs ${set.completed ? 'bg-success-bg text-success-text font-medium' : 'bg-card text-text-primary'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-text-secondary">{t('TEXT_CS_SET_NUMBER', { number: set.setNumber })}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSetCompleted(exercise.id, set.id)}
                  className={`min-h-11 min-w-11 rounded-lg inline-flex items-center justify-center motion-safe:transition-colors cursor-pointer ${
                    set.completed
                      ? 'bg-success text-on-primary'
                      : 'bg-input border border-border text-text-secondary hover:border-primary'
                  }`}
                  aria-label={t('TEXT_CS_TOGGLE_SET_ARIA', { number: set.setNumber })}
                >
                  <Check size={18} strokeWidth={2} aria-hidden="true" />
                </button>
                {exercise.sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveSet(exercise.id, set.id)}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-danger-text p-1 rounded-lg border border-border cursor-pointer"
                    aria-label={t('TEXT_CS_REMOVE_SET_ARIA', { number: set.setNumber })}
                  >
                    <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="block text-xs text-text-secondary uppercase">{t('TEXT_CS_WT_LABEL', { target: set.targetWeightKg })}</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={set.actualWeightKg}
                  onChange={(e) => onUpdateSetValue(exercise.id, set.id, 'actualWeightKg', Number(e.target.value))}
                  className="w-full min-h-11 px-2 py-1 rounded bg-input border border-border text-center text-text-primary font-semibold focus-visible:ring-1 focus-visible:ring-focus-ring"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-xs text-text-secondary uppercase">{t('TEXT_CS_REPS_LABEL', { target: set.targetReps })}</span>
                <input
                  type="number"
                  min="1"
                  value={set.actualReps}
                  onChange={(e) => onUpdateSetValue(exercise.id, set.id, 'actualReps', Number(e.target.value))}
                  className="w-full min-h-11 px-2 py-1 rounded bg-input border border-border text-center text-text-primary font-semibold focus-visible:ring-1 focus-visible:ring-focus-ring"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-xs text-text-secondary uppercase">{t('TEXT_CS_RPE_LABEL')}</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={set.rpe}
                  onChange={(e) => onUpdateSetValue(exercise.id, set.id, 'rpe', Number(e.target.value))}
                  className="w-full min-h-11 px-2 py-1 rounded bg-input border border-border text-center text-text-primary font-semibold focus-visible:ring-1 focus-visible:ring-focus-ring"
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      {/* Sets Desktop Table */}
      <div className="hidden md:block overflow-x-hidden">
        <table className="w-full text-xs text-start">
          <thead className="text-text-secondary uppercase border-b border-border text-xs">
            <tr>
              <th className="py-2 px-2 text-center w-12">{t('TEXT_CS_COL_SET')}</th>
              <th className="py-2 px-3">{t('TEXT_CS_COL_TARGET_WT')}</th>
              <th className="py-2 px-3">{t('TEXT_CS_COL_ACTUAL_WT')}</th>
              <th className="py-2 px-3">{t('TEXT_CS_COL_TARGET_REPS')}</th>
              <th className="py-2 px-3">{t('TEXT_CS_COL_ACTUAL_REPS')}</th>
              <th className="py-2 px-3">{t('TEXT_CS_RPE_LABEL')}</th>
              <th className="py-2 px-3 text-center w-16">{t('TEXT_CS_COL_DONE')}</th>
              <th className="py-2 px-1 text-center w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {exercise.sets.map((set) => (
              <tr
                key={set.id}
                className={`motion-safe:transition-colors ${set.completed ? 'bg-success-bg text-success-text font-medium' : 'text-text-primary'}`}
              >
                <td className="py-2 px-2 text-center font-bold text-text-secondary">
                  {set.setNumber}
                </td>
                <td className="py-2 px-3 text-text-secondary">
                  {set.targetWeightKg} kg
                </td>
                <td className="py-2 px-3">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={set.actualWeightKg}
                    onChange={(e) => onUpdateSetValue(exercise.id, set.id, 'actualWeightKg', Number(e.target.value))}
                    className="w-16 min-h-11 px-2 py-1 rounded bg-card border border-border text-center text-text-primary font-semibold focus-visible:ring-1 focus-visible:ring-focus-ring"
                  />
                </td>
                <td className="py-2 px-3 text-text-secondary">
                  {set.targetReps}
                </td>
                <td className="py-2 px-3">
                  <input
                    type="number"
                    min="1"
                    value={set.actualReps}
                    onChange={(e) => onUpdateSetValue(exercise.id, set.id, 'actualReps', Number(e.target.value))}
                    className="w-16 min-h-11 px-2 py-1 rounded bg-card border border-border text-center text-text-primary font-semibold focus-visible:ring-1 focus-visible:ring-focus-ring"
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={set.rpe}
                    onChange={(e) => onUpdateSetValue(exercise.id, set.id, 'rpe', Number(e.target.value))}
                    className="w-14 min-h-11 px-2 py-1 rounded bg-card border border-border text-center text-text-primary font-semibold focus-visible:ring-1 focus-visible:ring-focus-ring"
                  />
                </td>
                <td className="py-2 px-3 text-center">
                  <button
                    type="button"
                    onClick={() => onToggleSetCompleted(exercise.id, set.id)}
                    className={`min-h-11 min-w-11 rounded-lg inline-flex items-center justify-center motion-safe:transition-colors cursor-pointer ${
                      set.completed
                        ? 'bg-success text-on-primary'
                        : 'bg-card border border-border text-text-secondary hover:border-primary'
                    }`}
                    aria-label={t('TEXT_CS_TOGGLE_SET_ARIA', { number: set.setNumber })}
                  >
                    <Check size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                </td>
                <td className="py-2 px-1 text-center">
                  {exercise.sets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveSet(exercise.id, set.id)}
                      className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-danger-text rounded cursor-pointer"
                      aria-label={t('TEXT_CS_REMOVE_SET_ARIA', { number: set.setNumber })}
                    >
                      <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
