"use client";
// RESPONSIBILITY: Dynamic meal array section for DietFormModal with core meal protection and localized controls.
import { Lock, Plus, Trash2, Utensils } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TrainerLibraryMealsSectionProps } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsModalFormsProps';

const MEAL_ERROR_KEY_SET = new Set([
  'ERR_MEALS_MIN',
  'ERR_MEALS_MAX',
  'ERR_MEAL_NAME_REQUIRED',
  'ERR_MEAL_NAME_MAX',
  'ERR_MEAL_TIME_MAX',
  'ERR_MEAL_ITEMS_MAX',
  'ERR_MEAL_NOTES_MAX',
]);

/** Controlled meal breakdown list inside the Diet Plan modal form. */
export function TrainerCoachingDietLibraryAndAssignmentsDietFormMealsSection({
  fields,
  append,
  remove,
  register,
  errors,
}: TrainerLibraryMealsSectionProps) {
  const t = useTranslations('TRAINER_LIBRARY');

  const resolveMealError = (message?: string): string => {
    if (!message) return t('TEXT_GENERIC_REQUEST_ERROR');
    return MEAL_ERROR_KEY_SET.has(message) ? t(message) : t('TEXT_GENERIC_REQUEST_ERROR');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
          <Utensils size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          {t('TEXT_MEAL_BREAKDOWN_COUNT', { count: fields.length })}
        </p>
        <button
          type="button"
          onClick={() =>
            append({
              name: t('TEXT_DEFAULT_MEAL_NAME', { number: fields.length + 1 }),
              time: '',
              items: '',
              description: '',
            })
          }
          className="min-h-11 inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-primary-text hover:bg-primary-subtle rounded-lg border border-border cursor-pointer"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('TEXT_ADD_MEAL')}</span>
        </button>
      </div>

      {errors.meals?.message && (
        <p role="alert" className="text-xs text-danger-text mb-2">
          {resolveMealError(errors.meals.message)}
        </p>
      )}

      <div className="space-y-3">
        {fields.map((field, index) => {
          const initialName = field.name?.trim() ?? '';
          const isCoreMeal = ['breakfast', 'lunch', 'dinner'].includes(initialName.toLowerCase());
          const mealError = errors.meals?.[index];

          return (
            <div key={field.id} className="p-3.5 bg-input border border-border rounded-xl space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="w-6 h-6 rounded-full bg-primary-subtle text-primary-text text-xs font-bold flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                {isCoreMeal ? (
                  <div className="flex-1 min-w-40 min-h-11 px-3 py-1.5 bg-card border border-border rounded-lg text-sm font-bold text-text-primary flex items-center justify-between gap-2">
                    <span className="truncate">{initialName}</span>
                    <span className="text-xs text-text-secondary px-2 py-0.5 rounded-full bg-input border border-border inline-flex items-center gap-1 font-medium shrink-0">
                      <Lock size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
                      {t('TEXT_CORE_MEAL')}
                    </span>
                    <input type="hidden" {...register(`meals.${index}.name` as const)} />
                  </div>
                ) : (
                  <input
                    {...register(`meals.${index}.name` as const)}
                    maxLength={100}
                    aria-label={t('TEXT_MEAL_NAME_PLACEHOLDER')}
                    aria-invalid={Boolean(mealError?.name)}
                    placeholder={t('TEXT_MEAL_NAME_PLACEHOLDER')}
                    className="flex-1 min-w-40 min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  />
                )}
                <input
                  {...register(`meals.${index}.time` as const)}
                  maxLength={40}
                  aria-label={t('TEXT_MEAL_TIME_PLACEHOLDER')}
                  aria-invalid={Boolean(mealError?.time)}
                  placeholder={t('TEXT_MEAL_TIME_PLACEHOLDER')}
                  className="w-full sm:w-28 min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                {!isCoreMeal && fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label={t('TEXT_REMOVE_MEAL_ARIA', { number: index + 1 })}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 text-danger-text hover:bg-danger-bg rounded-lg cursor-pointer"
                  >
                    <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>

              {mealError?.name && (
                <p role="alert" className="text-xs text-danger-text">
                  {resolveMealError(mealError.name.message)}
                </p>
              )}
              {mealError?.time && (
                <p role="alert" className="text-xs text-danger-text">
                  {resolveMealError(mealError.time.message)}
                </p>
              )}

              <input
                {...register(`meals.${index}.items` as const)}
                maxLength={200}
                aria-label={t('TEXT_MEAL_ITEMS_PLACEHOLDER')}
                aria-invalid={Boolean(mealError?.items)}
                placeholder={t('TEXT_MEAL_ITEMS_PLACEHOLDER')}
                className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {mealError?.items && (
                <p role="alert" className="text-xs text-danger-text">
                  {resolveMealError(mealError.items.message)}
                </p>
              )}

              <input
                {...register(`meals.${index}.description` as const)}
                maxLength={200}
                aria-label={t('TEXT_MEAL_NOTES_PLACEHOLDER')}
                aria-invalid={Boolean(mealError?.description)}
                placeholder={t('TEXT_MEAL_NOTES_PLACEHOLDER')}
                className="w-full min-h-11 px-2.5 py-1 bg-card border border-border-input rounded-lg text-xs text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {mealError?.description && (
                <p role="alert" className="text-xs text-danger-text">
                  {resolveMealError(mealError.description.message)}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
