// RESPONSIBILITY: Local RAG markdown formatter for assigned-workout-plans GET ?format=rag (Rule 117).
import type { AssignedWorkoutPlanWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-types/manager-assigned-workout-plans.types';

/** Formats assigned workout plans array as clean UTF-8 markdown (zero PII phone/email fields). */
export function mapAssignedWorkoutPlansToRag(rows: readonly AssignedWorkoutPlanWire[]): string {
  const lines = [`# Assigned Workout Plans (${rows.length})`, ''];
  if (rows.length === 0) {
    lines.push('_No workout plan assignments matched the current filters._');
    return lines.join('\n');
  }
  for (const row of rows) {
    lines.push(
      `- **${row.memberName}** → ${row.planName} (Assigned by: ${row.assignedBy}, Start: ${row.startDate || 'N/A'})`,
    );
  }
  return lines.join('\n');
}
