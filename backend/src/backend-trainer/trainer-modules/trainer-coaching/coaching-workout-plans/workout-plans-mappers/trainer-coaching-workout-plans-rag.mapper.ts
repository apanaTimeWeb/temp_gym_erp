// RESPONSIBILITY: Local Markdown mapper powering ?format=rag on trainer workout plan GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local mapper -> text/markdown; charset=utf-8 (no internal IDs/PII leaked).

import type {
  TrainerWorkoutAssignedMemberWireData,
  TrainerWorkoutPlanListWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';

/** Renders paginated workout plan list as concise Markdown. */
export function mapWorkoutPlansListToRag(data: TrainerWorkoutPlanListWireData): string {
  const lines = [
    '# Trainer Workout Plans',
    `Total: ${data.total} | Page: ${data.page} | Limit: ${data.limit} | Sort: ${data.sortBy} (${data.sortDirection})`,
    '',
  ];
  if (data.workouts.length === 0) {
    lines.push('No workout plans matched the selected filters.');
    return lines.join('\n');
  }
  for (const plan of data.workouts) {
    const tagSummary = plan.tags.length > 0 ? plan.tags.join(', ') : 'None';
    lines.push(
      `- **${plan.name}** (${plan.level}) | Focus: ${plan.focus} | ${plan.days}d / ${plan.exercises} exercises | ${plan.duration} | Tags: ${tagSummary}`,
    );
  }
  return lines.join('\n');
}

/** Renders trainer-assigned member selector options as Markdown without PII. */
export function mapAssignedMembersToRag(data: TrainerWorkoutAssignedMemberWireData[]): string {
  const lines = ['# Trainer Assigned Members', `Total: ${data.length}`, ''];
  if (data.length === 0) {
    lines.push('No members are currently assigned to this trainer.');
    return lines.join('\n');
  }
  for (const member of data) {
    lines.push(`- ${member.name}`);
  }
  return lines.join('\n');
}
