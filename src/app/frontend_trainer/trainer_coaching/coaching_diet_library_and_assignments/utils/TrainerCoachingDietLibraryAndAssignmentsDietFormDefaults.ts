// RESPONSIBILITY: Default values and plan-to-form mapper for the Diet Plan create/edit/duplicate modal.
import type { TrainerLibraryDietPlanFormValues } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/schemas/TrainerCoachingDietLibraryAndAssignmentsDietFormSchema';
import type { TrainerLibraryDietPlan } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

export const DIET_FORM_EMPTY_DEFAULTS: TrainerLibraryDietPlanFormValues = {
  name: '',
  goal: 'Weight Loss',
  calories: 2000,
  protein: 150,
  carbs: 200,
  fats: 60,
  description: '',
  meals: [
    { name: 'Breakfast', time: '08:00 AM', items: 'Oats, scoop of whey protein, berries', description: 'Morning energy boost' },
    { name: 'Lunch', time: '01:00 PM', items: 'Grilled chicken breast, quinoa, steamed broccoli', description: 'High protein recovery' },
    { name: 'Dinner', time: '08:00 PM', items: 'Salmon fillet, sweet potato, leafy greens', description: 'Clean evening meal' },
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
    calories: source.calories ?? 2000,
    protein: source.protein ?? 150,
    carbs: source.carbs ?? 200,
    fats: source.fats ?? 60,
    description: source.description ?? '',
    meals: source.meals?.length
      ? source.meals.map((m) =>
          typeof m === 'string'
            ? { name: m, time: '', items: '', description: '' }
            : { name: m.name ?? 'Meal', time: m.time ?? '', items: m.items ?? '', description: m.description ?? '' },
        )
      : [{ name: 'Meal 1', time: '08:00 AM', items: '', description: '' }],
  };
}
