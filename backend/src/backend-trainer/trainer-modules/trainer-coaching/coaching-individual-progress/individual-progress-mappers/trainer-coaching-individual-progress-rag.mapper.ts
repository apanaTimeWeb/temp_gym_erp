// RESPONSIBILITY: Local Markdown mappers powering ?format=rag on progress tracking GET endpoints (Rule 117 — omits encrypted notes & internal IDs).
// FLOW: ResponseInterceptor (?format=rag) -> local mapper -> text/markdown; charset=utf-8.

import type {
  ProgressEntriesListWireData,
  ProgressMemberBasicWireData,
  ProgressSummaryWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';

/** Renders assigned progress members without internal IDs. */
export function mapProgressMembersToRag(data: ProgressMemberBasicWireData[]): string {
  const lines = ['# Progress Tracking Members', `Total: ${data.length}`, ''];
  if (data.length === 0) {
    lines.push('No members assigned to this trainer.');
    return lines.join('\n');
  }
  for (const m of data) lines.push(`- ${m.name}`);
  return lines.join('\n');
}

/** Renders member progress entries omitting sensitive medical notes. */
export function mapProgressEntriesToRag(data: ProgressEntriesListWireData): string {
  const lines = ['# Member Progress Entries', `Total: ${data.total} | Page: ${data.page} | Limit: ${data.limit}`, ''];
  if (data.entries.length === 0) {
    lines.push('No progress entries recorded.');
    return lines.join('\n');
  }
  for (const entry of data.entries) {
    const bf = entry.bodyFatPercent !== null ? ` | BF: ${entry.bodyFatPercent}%` : '';
    lines.push(`- **${entry.date}** | Weight: ${entry.weightKg} kg | BMI: ${entry.bmi}${bf}`);
  }
  return lines.join('\n');
}

/** Renders member progress summary omitting sensitive medical notes. */
export function mapProgressSummaryToRag(data: ProgressSummaryWireData): string {
  const lines = [
    `# Progress Summary — ${data.memberName}`,
    `Total Entries: ${data.totalEntries} | Weight Change: ${data.weightChangeKg} kg | BMI Change: ${data.bmiChange}`,
  ];
  if (data.latestEntry) {
    lines.push(`Latest (${data.latestEntry.date}): ${data.latestEntry.weightKg} kg | BMI: ${data.latestEntry.bmi}`);
  }
  return lines.join('\n');
}
