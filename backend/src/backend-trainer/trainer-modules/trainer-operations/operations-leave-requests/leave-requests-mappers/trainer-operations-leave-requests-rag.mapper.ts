// RESPONSIBILITY: Local Markdown mapper powering ?format=rag on GET /api/v1/trainer/trainer_schedule/leaves (Rule 117 — zero raw IDs/reason text).
// FLOW: ResponseInterceptor (?format=rag) -> mapLeaveRequestsToRag -> text/markdown; charset=utf-8.

import type { TrainerLeaveRequestWire } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';

/** Renders leave requests as concise PII-free Markdown (omits raw free-text reason & internal IDs). */
export function mapLeaveRequestsToRag(leaves: TrainerLeaveRequestWire[]): string {
  const lines = ['# Trainer Leave Requests', '', `Total: ${leaves.length}`, ''];
  if (leaves.length === 0) {
    lines.push('No leave requests found.');
    return lines.join('\n');
  }
  for (const leave of leaves) {
    lines.push(`- **${leave.startDate}** to **${leave.endDate}** (${leave.totalDays}d) — ${leave.status} [${leave.leaveType}]`);
  }
  return lines.join('\n');
}
