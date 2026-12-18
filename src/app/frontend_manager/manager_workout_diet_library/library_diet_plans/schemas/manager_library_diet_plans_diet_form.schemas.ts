import { z } from 'zod';

import { MANAGER_LIBRARY_DIET_PLANS_MAX_NUTRIENT_VALUE } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/constants/manager_library_diet_plans_shared.constants';


/**
 * @description Provides the ManagerLibraryDietPlansDietFormSchema implementation for the library module.
 * @dependencies @/app/frontend_manager/manager_workout_diet_library/manager_library_constants/ManagerLibraryDietPlansSharedConstants
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
const optionalNutrientSchema = z.undefined().or(
  z.coerce.number().min(0).max(MANAGER_LIBRARY_DIET_PLANS_MAX_NUTRIENT_VALUE),
);

export const managerLibraryDietFormSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  goal: z.string().min(1, 'Goal is required'),
  calories: optionalNutrientSchema,
  protein: optionalNutrientSchema,
  carbs: optionalNutrientSchema,
  fats: optionalNutrientSchema,
  description: z.string().optional(),
  meals: z.string().optional(),
});

export type ManagerLibraryDietPlansDietFormInput = z.input<typeof managerLibraryDietFormSchema>;
export type ManagerLibraryDietPlansDietFormValues = z.output<typeof managerLibraryDietFormSchema>;
