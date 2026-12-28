// RESPONSIBILITY: Local markdown RAG mappers for ?format=rag projections (Rule 117).
import type { ExerciseWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';

export function mapExercisesListToRag(payload: {
  readonly exercises: ExerciseWire[];
  readonly total: number;
}): string {
  if (payload.exercises.length === 0) return '# Exercise Library\nNo exercises found.';
  const rows = payload.exercises.map(
    (e) => `| ${e.name} | ${e.muscleGroup.join(', ')} | ${e.equipment} | ${e.difficulty} |`,
  );
  return [`# Exercise Library (${payload.total})`, '| Name | Muscles | Equipment | Difficulty |', '|---|---|---|---|', ...rows].join('\n');
}

export function mapExerciseDetailToRag(e: ExerciseWire): string {
  return [
    `# ${e.name}`,
    `- Muscles: ${e.muscleGroup.join(', ') || '—'}`,
    `- Equipment: ${e.equipment}`,
    `- Difficulty: ${e.difficulty}`,
    ...(e.category ? [`- Category: ${e.category}`] : []),
    ...(e.instructions ? [`- Instructions: ${e.instructions}`] : []),
  ].join('\n');
}
