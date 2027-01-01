// RESPONSIBILITY: Local Markdown mapper powering ?format=rag on GET /api/v1/trainer/schedule (Rule 117 — zero internal IDs/PII).
// FLOW: ResponseInterceptor (?format=rag) -> mapScheduleToRag -> text/markdown; charset=utf-8.

import type { TrainerScheduleWireData } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';

/** Renders weekly recurring availability and leave count as concise Markdown. */
export function mapScheduleToRag(data: TrainerScheduleWireData): string {
  const lines = ['# Trainer Weekly Availability', ''];
  for (const slot of data.availability) {
    const state = slot.isAvailable ? `${slot.startTime}-${slot.endTime}` : 'Off';
    lines.push(`- **${slot.day}**: ${state}`);
  }
  lines.push('', `Active Leave Requests: ${data.leaves.length}`);
  return lines.join('\n');
}
