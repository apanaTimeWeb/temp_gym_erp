// RESPONSIBILITY: Escaped secret-free Markdown formatter for GET /summary ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> emits aggregate status bullets only.

import type { SystemOpsSummaryWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-types/superadmin-overview.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Formats System Ops summary snapshot into escaped Markdown bullets. */
export function mapOverviewSummaryToRag(summary: SystemOpsSummaryWire): string {
  return [
    '# System Operations Summary',
    '',
    `- **Infrastructure Status:** ${summary.infrastructureStatus}`,
    `- **Pending Jobs:** ${summary.pendingJobs}`,
    `- **Backup Status:** ${summary.backupStatus}`,
    `- **Last Backup At:** ${escapeMd(summary.lastBackupAt ?? 'Never')}`,
    `- **Migration Status:** ${summary.migrationStatus}`,
  ].join('\n');
}
