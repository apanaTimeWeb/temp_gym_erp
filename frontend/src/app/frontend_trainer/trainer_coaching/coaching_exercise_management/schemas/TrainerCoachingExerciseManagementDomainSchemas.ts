import { z } from 'zod';

const TrainerWorkoutOptionalHttpUrlSchema = z.string().trim().max(500, 'ERR_MEDIA_URL_MAX').optional().refine((value) => {
  if (!value) return true;
  try { const parsed = new URL(value); return parsed.protocol === 'http:' || parsed.protocol === 'https:'; } catch { return false; }
}, 'ERR_INVALID_MEDIA_URL');

export const TrainerWorkoutExerciseSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(2, 'ERR_NAME_REQUIRED').max(120, 'ERR_NAME_MAX'),
  category: z.string().max(64).optional(),
  muscleGroup: z.array(z.string().max(64)).max(20).optional(),
  equipment: z.string().max(80).optional(),
  difficulty: z.string().max(40),
  instructions: z.string().max(1000, 'ERR_INSTRUCTIONS_MAX').optional(),
  videoUrl: TrainerWorkoutOptionalHttpUrlSchema,
  imageUrl: TrainerWorkoutOptionalHttpUrlSchema,
  isActive: z.boolean(),
  sets: z.number().optional(),
  reps: z.string().optional(),
  duration: z.string().optional(),
  description: z.string().max(1000, 'ERR_INSTRUCTIONS_MAX').optional(),
});

export const TrainerWorkoutCreateExerciseSchema = TrainerWorkoutExerciseSchema.omit({ id: true, isActive: true }).extend({
  muscle: z.string().trim().min(2, 'ERR_PRIMARY_MUSCLE_REQUIRED').max(64, 'ERR_MUSCLE_MAX'),
});

export const TrainerWorkoutUpdateExerciseSchema = TrainerWorkoutCreateExerciseSchema.partial().strict();

export const TrainerWorkoutEMPTY_EXERCISE_FORM: z.input<typeof TrainerWorkoutCreateExerciseSchema> = { 
  name: '', 
  muscle: '', 
  category: 'Strength',
  equipment: 'Barbell', 
  difficulty: 'Beginner',
  instructions: '',
  videoUrl: ''
};
