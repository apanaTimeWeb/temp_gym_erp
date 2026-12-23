// RESPONSIBILITY: Escaped secret-free Markdown formatters for all backup GET ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> strips signed query tokens & internal storage paths.

import type {
  BackupHealthWire,
  BackupRecordWire,
  BackupScheduleWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Formats backup list page into escaped Markdown table. */
export function mapBackupsListToRag(items: readonly BackupRecordWire[]): string {
  const lines = [
    '# Database Backups',
    '',
    `Total snapshots on page: ${items.length}`,
    '',
    '| ID | Tenant | Database | Size (MB) | Status | Timestamp |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  for (const item of items) {
    lines.push(
      `| ${escapeMd(item.id)} | ${escapeMd(item.tenantName)} | ${escapeMd(item.databaseName)} | ${item.sizeMB} | ${item.status} | ${escapeMd(item.timestamp)} |`,
    );
  }
  return lines.join('\n');
}

/** Formats automated backup schedule into escaped Markdown bullets. */
export function mapBackupScheduleToRag(schedule: BackupScheduleWire): string {
  return [
    '# Backup Schedule',
    '',
    `- **Cron:** ${escapeMd(schedule.cronExpression)}`,
    `- **Retention Days:** ${schedule.retentionDays}`,
    `- **Updated At:** ${escapeMd(schedule.updatedAt || 'Default')}`,
  ].join('\n');
}

/** Formats backup health posture & restore history into escaped Markdown. */
export function mapBackupHealthToRag(health: BackupHealthWire): string {
  const lines = [
    '# Backup Health Summary',
    '',
    `- **Healthy Gyms:** ${health.summary.healthy}`,
    `- **Warning Gyms:** ${health.summary.warning}`,
    `- **Failed Gyms:** ${health.summary.failed}`,
    `- **Last Restore Test:** ${escapeMd(health.summary.lastRestoreTest || 'Never')}`,
    `- **Restore Test Status:** ${escapeMd(health.summary.restoreTestStatus)}`,
    `- **RPO:** ${escapeMd(health.summary.recoveryPointTarget)}`,
    `- **RTO:** ${escapeMd(health.summary.recoveryTimeTarget)}`,
    '',
    `Tracked gyms: ${health.tenants.length}`,
    `Restore runs recorded: ${health.restoreHistory.length}`,
  ];
  return lines.join('\n');
}

/** Redacts short-lived pre-signed query tokens when ?format=rag is requested on download endpoint. */
export function mapBackupDownloadToRag(): string {
  return [
    '# Backup Archive Download',
    '',
    '- **Status:** Signed download URL issued (short-lived expiry; token redacted from RAG output).',
  ].join('\n');
}
