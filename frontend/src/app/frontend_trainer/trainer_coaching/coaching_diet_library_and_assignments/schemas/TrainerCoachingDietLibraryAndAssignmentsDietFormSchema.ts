import { z } from 'zod';

export const TrainerLibraryDietPlanMealItemSchema = z.object({
  name: z.string().trim().min(1, 'ERR_MEAL_NAME_REQUIRED').max(100, 'ERR_MEAL_NAME_MAX'),
  time: z.string().trim().max(40, 'ERR_MEAL_TIME_MAX').optional(),
  items: z.string().trim().max(200, 'ERR_MEAL_ITEMS_MAX').optional(),
  description: z.string().trim().max(200, 'ERR_MEAL_NOTES_MAX').optional(),
});

export const TrainerLibraryDietPlanFormSchema = z.object({
  name: z.string().trim().min(2, 'ERR_PLAN_NAME_MIN').max(120, 'ERR_PLAN_NAME_MAX'),
  goal: z.string().trim().min(2, 'ERR_GOAL_MIN').max(60, 'ERR_GOAL_MAX'),
  calories: z.number().int('ERR_WHOLE_NUMBER').min(100, 'ERR_CALORIES_MIN').max(15000, 'ERR_CALORIES_MAX'),
  protein: z.number().int('ERR_WHOLE_NUMBER').min(0, 'ERR_PROTEIN_MIN').max(1000, 'ERR_PROTEIN_MAX'),
  carbs: z.number().int('ERR_WHOLE_NUMBER').min(0, 'ERR_CARBS_MIN').max(2000, 'ERR_CARBS_MAX'),
  fats: z.number().int('ERR_WHOLE_NUMBER').min(0, 'ERR_FATS_MIN').max(1000, 'ERR_FATS_MAX'),
  description: z.string().trim().max(300, 'ERR_DESCRIPTION_MAX').optional(),
  meals: z.array(TrainerLibraryDietPlanMealItemSchema).min(1, 'ERR_MEALS_MIN').max(30, 'ERR_MEALS_MAX'),
});

export type TrainerLibraryDietPlanFormValues = z.infer<typeof TrainerLibraryDietPlanFormSchema>;
