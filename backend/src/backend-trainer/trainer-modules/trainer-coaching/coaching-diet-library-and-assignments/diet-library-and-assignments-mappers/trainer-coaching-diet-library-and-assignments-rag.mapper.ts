// RESPONSIBILITY: Local Markdown mapper powering ?format=rag on trainer diet library GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local mapper -> text/markdown; charset=utf-8 (no internal IDs/PII).

import type {
  TrainerDietAssignedMemberWireData,
  TrainerDietPlanListWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';

/** Renders diet plan collection as concise Markdown. */
export function mapDietPlansListToRag(data: TrainerDietPlanListWireData): string {
  const lines = ['# Trainer Diet Library', `Total: ${data.total}`, ''];
  if (data.dietPlans.length === 0) {
    lines.push('No diet plans matched the selected filters.');
    return lines.join('\n');
  }
  for (const plan of data.dietPlans) {
    const kcal = plan.calories !== undefined ? `${plan.calories} kcal` : 'n/a';
    const pending = plan.deletionRequested ? ' | Deletion Requested' : '';
    lines.push(`- **${plan.name}** (${plan.goal}) | Calories: ${kcal} | Meals: ${plan.meals.length}${pending}`);
  }
  return lines.join('\n');
}

/** Renders trainer-assigned members and diet assignment status as Markdown without PII. */
export function mapDietAssignedMembersToRag(data: TrainerDietAssignedMemberWireData[]): string {
  const lines = ['# Trainer Assigned Members (Diet Status)', `Total: ${data.length}`, ''];
  if (data.length === 0) {
    lines.push('No members are currently assigned to this trainer.');
    return lines.join('\n');
  }
  for (const member of data) {
    const status = member.assignedDietPlanId ? 'Diet Assigned' : 'Unassigned';
    lines.push(`- ${member.name} (${status})`);
  }
  return lines.join('\n');
}
