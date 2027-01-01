// RESPONSIBILITY: Local Markdown mappers powering ?format=rag on progress comparison GET endpoints (Rule 117 — zero PII/IDs).
// FLOW: ResponseInterceptor (?format=rag) -> local mapper -> text/markdown; charset=utf-8.

import type {
  ComparisonMemberSnapshotWireData,
  ComparisonMemberWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-types/trainer-coaching-progress-comparison.types';

/** Renders assigned comparison members without internal IDs. */
export function mapComparisonMembersToRag(data: ComparisonMemberWireData[]): string {
  const lines = ['# Progress Comparison Members', `Total: ${data.length}`, ''];
  if (data.length === 0) {
    lines.push('No members assigned to this trainer.');
    return lines.join('\n');
  }
  for (const m of data) lines.push(`- ${m.name}`);
  return lines.join('\n');
}

/** Renders side-by-side progress snapshots as concise Markdown without IDs or medical notes. */
export function mapComparisonSnapshotsToRag(data: ComparisonMemberSnapshotWireData[]): string {
  const lines = ['# Member Progress Comparison', `Compared: ${data.length}`, ''];
  if (data.length === 0) {
    lines.push('No snapshots available.');
    return lines.join('\n');
  }
  for (const s of data) {
    const wt = s.latestWeightKg !== null ? `${s.latestWeightKg} kg` : 'n/a';
    const chg = s.weightChangeKg !== null ? ` (${s.weightChangeKg >= 0 ? '+' : ''}${s.weightChangeKg} kg)` : '';
    lines.push(`- **${s.memberName}** | Latest: ${wt}${chg} | Entries: ${s.totalEntries} | Trend: ${s.trend}`);
  }
  return lines.join('\n');
}
