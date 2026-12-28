// RESPONSIBILITY: Local RAG markdown formatter for workout-plan-management GET ?format=rag routes (Rule 117).
import type { WorkoutWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';

function formatDaysLabel(days: WorkoutWire['days']): string {
  return Array.isArray(days) ? `${days.length} structured day(s)` : `${days} day(s)`;
}

/** Formats paginated workout plans as clean UTF-8 markdown. */
export function mapWorkoutPlansListToRag(payload: {
  readonly workouts: WorkoutWire[];
  readonly total: number;
}): string {
  const lines = [`# Workout Plans (${payload.total} total)`, ''];
  if (payload.workouts.length === 0) {
    lines.push('_No workout plans matched the current filters._');
    return lines.join('\n');
  }
  for (const w of payload.workouts) {
    lines.push(`- **${w.name}** [${w.level}] — ${formatDaysLabel(w.days)}, ${w.exercises} exercises, ${w.duration || 'N/A'} (Focus: ${w.focus || 'N/A'})`);
  }
  return lines.join('\n');
}

/** Formats one workout plan detail as clean UTF-8 markdown. */
export function mapWorkoutPlanDetailToRag(w: WorkoutWire): string {
  return [
    `# ${w.name}`,
    `- **Level:** ${w.level}`,
    `- **Focus:** ${w.focus || 'N/A'}`,
    `- **Days:** ${formatDaysLabel(w.days)}`,
    `- **Exercises:** ${w.exercises}`,
    `- **Duration:** ${w.duration || 'N/A'}`,
    `- **Tags:** ${w.tags.length > 0 ? w.tags.join(', ') : 'None'}`,
    `- **Active:** ${w.isActive ? 'Yes' : 'No'}`,
  ].join('\n');
}
