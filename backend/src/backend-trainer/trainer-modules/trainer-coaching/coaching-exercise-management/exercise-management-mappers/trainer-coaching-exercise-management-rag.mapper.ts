// RESPONSIBILITY: Local RAG Markdown projection for GET /api/v1/trainer/trainer_workout/exercises?format=rag (Rule 117).
// FLOW: ResponseInterceptor detects @RagResponse -> mapExercisesListToRag(data) -> text/markdown; charset=utf-8.

import type { TrainerExerciseListWireData } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';

/** Renders exercise library list as clean Markdown. */
export function mapExercisesListToRag(data: TrainerExerciseListWireData): string {
  const header = ['# Trainer Exercise Library', '', `- **Total Matching:** ${data.total}`, `- **Page:** ${data.page}`, ''];
  if (data.exercises.length === 0) return [...header, 'No exercises matched the selected filters.'].join('\n');
  const lines = data.exercises.map(
    (e) => `- **${e.name}** (${e.difficulty}) — ${e.muscleGroup.join(', ')}${e.equipment ? ` | ${e.equipment}` : ''}`,
  );
  return [...header, ...lines].join('\n');
}
