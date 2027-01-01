// RESPONSIBILITY: Clean empty create defaults and plan-to-form mapper for the Diet Plan create/edit/duplicate modal.
import type { TrainerLibraryDietPlanFormValues } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/schemas/TrainerCoachingDietLibraryAndAssignmentsDietFormSchema';
import type { TrainerLibraryDietPlan } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

export const DIET_FORM_EMPTY_DEFAULTS: TrainerLibraryDietPlanFormValues = {
  name: '',
  goal: 'Weight Loss',
  calories: 0,
  protein: 0,
  carbs: 0,
  fats: 0,
  description: '',
  meals: [
    { name: '', time: '', items: '', description: '' },
  ],
};

/** Maps an edited or duplicated diet plan to validated form initial values. */
export function buildDietFormInitialValues(
  plan: TrainerLibraryDietPlan | null,
  templatePlan?: TrainerLibraryDietPlan | null,
): TrainerLibraryDietPlanFormValues {
  const source = plan ?? templatePlan;
  if (!source) return DIET_FORM_EMPTY_DEFAULTS;
  return {
    name: plan ? source.name : `${source.name} (Copy)`,
    goal: source.goal || 'Weight Loss',
    calories: source.calories ?? 0,
    protein: source.protein ?? 0,
    carbs: source.carbs ?? 0,
    fats: source.fats ?? 0,
    description: source.description ?? '',
    meals: source.meals?.length
      ? source.meals.map((m) =>
          typeof m === 'string'
            ? { name: m, time: '', items: '', description: '' }
            : { name: m.name ?? '', time: m.time ?? '', items: m.items ?? '', description: m.description ?? '' },
        )
      : [{ name: '', time: '', items: '', description: '' }],
  };
}
