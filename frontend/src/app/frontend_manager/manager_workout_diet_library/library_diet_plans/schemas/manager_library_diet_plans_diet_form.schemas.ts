import { z } from 'zod';

import { MANAGER_LIBRARY_DIET_PLANS_MAX_NUTRIENT_VALUE } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/constants/manager_library_diet_plans_shared.constants';

/**
 * @description Provides the ManagerLibraryDietPlansDietFormSchema implementation for the library module.
 * @dependencies Local nutrient max constant only.
 * @edge-case Mirrors input maxLength bounds and trims whitespace-only entries.
 */
const optionalNutrientSchema = z.undefined().or(
  z.coerce.number().min(0).max(MANAGER_LIBRARY_DIET_PLANS_MAX_NUTRIENT_VALUE),
);

export const managerLibraryDietFormSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120, 'Name is too long'),
  goal: z.string().trim().min(1, 'Goal is required').max(60, 'Goal is too long'),
  calories: optionalNutrientSchema,
  protein: optionalNutrientSchema,
  carbs: optionalNutrientSchema,
  fats: optionalNutrientSchema,
  description: z.string().trim().max(300, 'Description is too long').optional(),
  meals: z.string().trim().max(2000, 'Meals text is too long').optional(),
});

export type ManagerLibraryDietPlansDietFormInput = z.input<typeof managerLibraryDietFormSchema>;
export type ManagerLibraryDietPlansDietFormValues = z.output<typeof managerLibraryDietFormSchema>;
