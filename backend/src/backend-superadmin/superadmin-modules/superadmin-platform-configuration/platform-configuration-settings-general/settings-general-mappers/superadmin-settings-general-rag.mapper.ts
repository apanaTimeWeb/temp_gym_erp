// RESPONSIBILITY: Secret-free, escaped Markdown formatters for GET ?format=rag responses (Rule 117).
// FLOW: QueryController @RagResponse -> mapSettingsToRag() / mapGovernanceToRag() -> safe Markdown string.

import type {
  PlatformSettingWire,
  SettingsGovernanceOverviewWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Projects settings list into Markdown while strictly redacting empty/sensitive values. */
export function mapSettingsToRag(items: readonly PlatformSettingWire[]): string {
  const lines: string[] = [
    '# Platform Settings',
    '',
    `Total settings: ${items.length}`,
    '',
    '| Key | Category | Type | Value |',
    '| --- | --- | --- | --- |',
  ];
  for (const item of items) {
    const safeVal = item.value === '' ? '[REDACTED_OR_EMPTY]' : escapeMd(item.value);
    lines.push(
      `| ${escapeMd(item.key)} | ${escapeMd(item.category)} | ${item.dataType} | ${safeVal} |`,
    );
  }
  return lines.join('\n');
}

/** Projects governance summary buckets into secret-free Markdown. */
export function mapGovernanceToRag(overview: SettingsGovernanceOverviewWire): string {
  const sections: Array<[string, ReadonlyArray<{ label: string; value: string }>]> = [
    ['Billing', overview.billing],
    ['Security', overview.security],
    ['Data', overview.data],
    ['Communication', overview.communication],
  ];
  const lines: string[] = ['# Platform Settings Governance', ''];
  for (const [heading, rows] of sections) {
    lines.push(`## ${heading} (${rows.length})`);
    for (const row of rows) {
      lines.push(`- **${escapeMd(row.label)}**: ${escapeMd(row.value)}`);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}
