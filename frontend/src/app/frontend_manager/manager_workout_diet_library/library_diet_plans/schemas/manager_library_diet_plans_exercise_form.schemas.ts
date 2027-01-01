import { z } from 'zod';

/**
 * @description Provides the ManagerLibraryDietPlansExerciseFormSchema implementation for the library module.
 * @dependencies Only local module configuration and approved framework primitives.
 * @edge-case Mirrors input maxLength bounds (description 500, name 120, muscleGroup 200, videoUrl 500).
 */
export const managerLibraryExerciseFormSchema = z.object({
  name: z.string().trim().min(2, 'Exercise name is required').max(120, 'Exercise name is too long'),
  category: z.string().trim().min(2, 'Category is required').max(60, 'Category is too long'),
  muscleGroup: z.string().trim().max(200, 'Muscle groups are too long'),
  sets: z.number().min(0).max(100).optional(),
  reps: z.number().min(0).max(1000).optional(),
  duration: z.number().min(0).max(1440).optional(),
  difficulty: z.string().min(1, 'Difficulty is required'),
  description: z.string().trim().max(500, 'Description is too long'),
  videoUrl: z.string().trim().max(500, 'URL is too long').url('Enter a valid URL').or(z.literal('')),
  isActive: z.boolean(),
});

export type ManagerLibraryDietPlansExerciseFormSchemaValues = z.infer<typeof managerLibraryExerciseFormSchema>;
