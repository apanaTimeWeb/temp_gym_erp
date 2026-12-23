// RESPONSIBILITY: Escaped payload/secret-free Markdown formatters for system-ops-jobs GET ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> omits job payloads and raw error traces.

import type {
  BackgroundJobWire,
  QueueHealthWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Formats job list page into escaped payload-free Markdown table. */
export function mapJobsListToRag(items: readonly BackgroundJobWire[]): string {
  const lines = [
    '# Background Jobs',
    '',
    `Jobs on page: ${items.length}`,
    '',
    '| ID | Queue | Job | Status | Attempts |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const job of items) {
    lines.push(
      `| ${escapeMd(job.id)} | ${escapeMd(job.queueName)} | ${escapeMd(job.jobName)} | ${job.status} | ${job.attempts} |`,
    );
  }
  return lines.join('\n');
}

/** Formats queue health summary into escaped Markdown bullets. */
export function mapQueueHealthToRag(health: QueueHealthWire): string {
  return [
    '# Queue Health Summary',
    '',
    `- **Waiting:** ${health.summary.waiting}`,
    `- **Running:** ${health.summary.running}`,
    `- **Failed (24h):** ${health.summary.failed24h}`,
    `- **Dead-letter:** ${health.summary.deadLetter}`,
    `- **Oldest waiting (min):** ${health.summary.oldestWaitingMinutes}`,
    `- **Queues tracked:** ${health.queues.length}`,
  ].join('\n');
}
