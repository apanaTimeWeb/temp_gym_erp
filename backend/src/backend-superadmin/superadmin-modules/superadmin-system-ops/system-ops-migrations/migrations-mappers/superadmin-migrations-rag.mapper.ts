// RESPONSIBILITY: Escaped secret-free Markdown formatter for GET /migrations ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> omits raw errorLog traces.

import type { MigrationLogWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Formats paginated migration rollout runs into escaped error-free Markdown table. */
export function mapMigrationsListToRag(items: readonly MigrationLogWire[]): string {
  const lines = [
    '# Schema Migration Rollouts',
    '',
    `Runs on page: ${items.length}`,
    '',
    '| ID | Version | Tenant | Status | Applied At |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const item of items) {
    lines.push(
      `| ${escapeMd(item.id)} | ${escapeMd(item.version)} | ${escapeMd(item.targetTenants)} | ${item.status} | ${escapeMd(item.appliedAt ?? 'Pending')} |`,
    );
  }
  return lines.join('\n');
}
