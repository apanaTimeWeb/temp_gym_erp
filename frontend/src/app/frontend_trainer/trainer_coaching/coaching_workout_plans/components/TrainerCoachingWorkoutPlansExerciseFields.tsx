"use client";
// RESPONSIBILITY: Renders the repeatable exercise rows inside the Trainer workout form with Day-Wise Splits.
// DATA FLOW: React Hook Form field array → TrainerWorkoutExerciseFields → form inputs.
import { useMemo, useState } from 'react';
import { Plus, Trash2, Dumbbell, Calendar, Layers } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFieldArray } from 'react-hook-form';

import { useTrainerInfrastructureConfirm } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureConfirm';
import { TRAINER_WORKOUT_DEFAULT_EXERCISE } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/utils/TrainerCoachingWorkoutPlansFormConstants';
import type { TrainerWorkoutExerciseFieldsProps } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansExerciseFieldsProps';

export const TRAINER_WORKOUT_EXERCISE_LIBRARY = [
  { name: 'Barbell Bench Press', category: 'Strength', muscle: 'Chest, Triceps, Shoulders', equipment: 'Barbell' },
  { name: 'Incline Dumbbell Press', category: 'Hypertrophy', muscle: 'Upper Chest, Deltoids', equipment: 'Dumbbell' },
  { name: 'Chest Press Machine', category: 'Strength', muscle: 'Chest, Triceps', equipment: 'Machine' },
  { name: 'Barbell Squat', category: 'Strength', muscle: 'Quadriceps, Glutes', equipment: 'Barbell' },
  { name: 'Leg Press', category: 'Strength', muscle: 'Quadriceps, Glutes', equipment: 'Machine' },
  { name: 'Romanian Deadlift', category: 'Strength', muscle: 'Hamstrings, Lower Back', equipment: 'Barbell' },
  { name: 'Lying Leg Curl', category: 'Hypertrophy', muscle: 'Hamstrings', equipment: 'Machine' },
  { name: 'Calf Raise', category: 'Strength', muscle: 'Calves', equipment: 'Machine' },
  { name: 'Lat Pulldown', category: 'Strength', muscle: 'Back, Biceps', equipment: 'Cable' },
  { name: 'Seated Cable Row', category: 'Strength', muscle: 'Mid-Back, Lats', equipment: 'Cable' },
  { name: 'Overhead Press', category: 'Strength', muscle: 'Shoulders, Triceps', equipment: 'Barbell' },
  { name: 'Lateral Raise', category: 'Hypertrophy', muscle: 'Side Deltoids', equipment: 'Dumbbell' },
  { name: 'Dumbbell Bicep Curl', category: 'Hypertrophy', muscle: 'Biceps', equipment: 'Dumbbell' },
  { name: 'Tricep Rope Pushdown', category: 'Hypertrophy', muscle: 'Triceps', equipment: 'Cable' },
  { name: 'Plank', category: 'Core', muscle: 'Core, Abs', equipment: 'Bodyweight' },
  { name: 'Hanging Leg Raise', category: 'Core', muscle: 'Abs, Hip Flexors', equipment: 'Bodyweight' },
];

export default function TrainerWorkoutExerciseFields({ control, register }: TrainerWorkoutExerciseFieldsProps) {
  const t = useTranslations('TRAINER_WORKOUT');
  const { fields, append, remove } = useFieldArray({ control, name: 'workoutExercises' });
  const { confirm } = useTrainerInfrastructureConfirm();
  const defaultDayLabel = t('TEXT_WP_DAY_DEFAULT');

  const initialDays = useMemo(() => {
    const rawFields = fields as Array<{ day?: string }>;
    const collected = Array.from(new Set(rawFields.map((f) => f.day || defaultDayLabel)));
    return collected.length > 0 ? collected : [defaultDayLabel];
  }, [fields, defaultDayLabel]);

  const [customDays, setCustomDays] = useState<string[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>(defaultDayLabel);
  const daysList = useMemo(
    () => Array.from(new Set([...initialDays, ...customDays])),
    [initialDays, customDays],
  );
  const activeDay = daysList.includes(selectedDay) ? selectedDay : (daysList[0] ?? defaultDayLabel);

  const handleAddDay = () => {
    const nextDayNumber = daysList.length + 1;
    const newDayName = t('TEXT_WP_DAY_NUMBER', { number: nextDayNumber });
    if (!daysList.includes(newDayName)) {
      setCustomDays((prev) => [...prev, newDayName]);
    }
    setSelectedDay(newDayName);
  };

  const handleAppend = () => {
    append({
      ...TRAINER_WORKOUT_DEFAULT_EXERCISE,
      day: activeDay,
      sortOrder: fields.length,
    });
  };

  const handleRemove = async (index: number) => {
    const approved = await confirm({
      title: t('TEXT_REMOVE_EXERCISE_TITLE'),
      message: t('TEXT_REMOVE_EXERCISE_MESSAGE'),
      type: 'danger',
      confirmText: t('TEXT_REMOVE'),
    });
    if (approved) remove(index);
  };

  const activeDayExercises = fields
    .map((field, index) => ({ field, index }))
    .filter(({ field }: { field: { day?: string } }) => (field.day || defaultDayLabel) === activeDay);

  return (
    <div className="pt-4 border-t border-border mt-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <label className="block text-sm font-bold text-text-primary flex items-center gap-1.5">
            <Layers size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
            {t('TEXT_WORKOUT_EXERCISES')} ({t('TEXT_WP_DAY_WISE_SPLIT')})
          </label>
          <p className="text-xs text-text-secondary mt-0.5">
            {t('TEXT_WP_DAY_SPLITS_HINT')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAddDay}
            className="min-h-11 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border text-text-secondary hover:text-primary-text hover:bg-input flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_workout-add-day-split"
          >
            <Calendar size={16} strokeWidth={2} aria-hidden="true" />
            {t('TEXT_WP_ADD_DAY_SPLIT')}
          </button>
          <button
            type="button"
            onClick={handleAppend}
            className="min-h-11 text-xs font-semibold text-on-primary bg-primary px-3 py-1.5 rounded-lg flex items-center gap-1.5 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_workout-trainerworkoutexercisefields-button_1"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            {t('TEXT_ADD_EXERCISE')}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-border mb-3 custom-scrollbar">
        {daysList.map((day) => {
          const count = fields.filter((f: { day?: string }) => (f.day || defaultDayLabel) === day).length;
          const isActive = activeDay === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`min-h-9 px-3 py-1.5 text-xs font-medium rounded-lg border shrink-0 motion-safe:transition-all cursor-pointer ${
                isActive
                  ? 'bg-primary-subtle border-border-focus text-primary-text font-semibold'
                  : 'bg-card border-transparent text-text-secondary hover:bg-input hover:text-primary-text'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
            >
              <span>{day}</span>
              <span className="ms-1.5 px-1.5 py-0.2 rounded-full bg-input text-xs opacity-80 tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {activeDayExercises.map(({ field, index }) => (
          <div
            key={field.id}
            className="bg-floating border border-border rounded-xl p-3 grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end"
          >
            <input type="hidden" {...register(`workoutExercises.${index}.day`)} value={activeDay} />

            <div className="col-span-2 sm:col-span-5">
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor={`trainer-workout-exercise-${index}-name`}
                  className="block text-xs uppercase font-bold text-text-secondary"
                >
                  {t('TEXT_EXERCISE_NAME_4622A0')}
                </label>
                <span className="text-xs text-text-secondary font-medium">{t('TEXT_WP_LIBRARY_INTEGRATED')}</span>
              </div>
              <input
                id={`trainer-workout-exercise-${index}-name`}
                type="text"
                list="trainer-workout-exercise-library-list"
                placeholder={t('TEXT_WP_EXERCISE_PLACEHOLDER')}
                {...register(`workoutExercises.${index}.name`)}
                className="w-full min-h-11 px-2.5 py-1.5 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid={`trainer_workout-exercise-fields-name-${field.id}`}
              />
            </div>
            <div className="col-span-1 sm:col-span-1">
              <label
                htmlFor={`trainer-workout-exercise-${index}-sets`}
                className="block text-xs uppercase font-bold text-text-secondary mb-1"
              >
                {t('TEXT_SETS')}
              </label>
              <input
                id={`trainer-workout-exercise-${index}-sets`}
                type="number"
                min="1"
                max="20"
                step="1"
                {...register(`workoutExercises.${index}.sets`, { valueAsNumber: true })}
                className="w-full min-h-11 px-2 py-1.5 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid={`trainer_workout-exercise-fields-sets-${field.id}`}
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label
                htmlFor={`trainer-workout-exercise-${index}-reps`}
                className="block text-xs uppercase font-bold text-text-secondary mb-1"
              >
                {t('TEXT_REPS')}
              </label>
              <input
                id={`trainer-workout-exercise-${index}-reps`}
                type="text"
                placeholder={t('TEXT_WP_REPS_PLACEHOLDER')}
                {...register(`workoutExercises.${index}.reps`)}
                className="w-full min-h-11 px-2 py-1.5 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid={`trainer_workout-exercise-fields-reps-${field.id}`}
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label
                htmlFor={`trainer-workout-exercise-${index}-weight`}
                className="block text-xs uppercase font-bold text-text-secondary mb-1"
              >
                {t('TEXT_WEIGHT')}
              </label>
              <input
                id={`trainer-workout-exercise-${index}-weight`}
                type="text"
                placeholder={t('TEXT_WP_WEIGHT_PLACEHOLDER')}
                {...register(`workoutExercises.${index}.weight`)}
                className="w-full min-h-11 px-2 py-1.5 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid={`trainer_workout-exercise-fields-weight-${field.id}`}
              />
            </div>
            <div className="col-span-1 sm:col-span-1">
              <label
                htmlFor={`trainer-workout-exercise-${index}-rest`}
                className="block text-xs uppercase font-bold text-text-secondary mb-1"
              >
                {t('TEXT_REST')}
              </label>
              <input
                id={`trainer-workout-exercise-${index}-rest`}
                type="text"
                placeholder={t('TEXT_WP_REST_PLACEHOLDER')}
                {...register(`workoutExercises.${index}.restTime`)}
                className="w-full min-h-11 px-2 py-1.5 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid={`trainer_workout-exercise-fields-rest-${field.id}`}
              />
            </div>
            <div className="col-span-2 sm:col-span-1 flex justify-end items-end">
              <button
                type="button"
                aria-label={t('TEXT_REMOVE_EXERCISE')}
                onClick={() => void handleRemove(index)}
                className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-danger-text hover:bg-danger-bg rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                data-testid={`trainer_workout-exercise-fields-remove-${field.id}`}
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}

        {activeDayExercises.length === 0 && (
          <div className="text-center py-6 border border-dashed border-border rounded-xl text-text-secondary text-sm">
            <Dumbbell size={18} className="mx-auto mb-2 opacity-50" strokeWidth={2} aria-hidden="true" />
            {t('TEXT_WP_NO_DAY_EXERCISES', { day: activeDay })}
          </div>
        )}
      </div>

      <datalist id="trainer-workout-exercise-library-list">
        {TRAINER_WORKOUT_EXERCISE_LIBRARY.map((ex) => (
          <option key={ex.name} value={ex.name}>
            {t('TEXT_WP_EXERCISE_LIB_OPTION', { category: ex.category, muscle: ex.muscle, equipment: ex.equipment })}
          </option>
        ))}
      </datalist>
    </div>
  );
}
