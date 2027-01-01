// RESPONSIBILITY: PII-free escaped Markdown formatter for GET /white-labeling/domains?format=rag (Rule 117).
// FLOW: QueryController @RagResponse -> mapWhiteLabelDomainsToRag() -> safe Markdown table.

import type { WhiteLabelDomainWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Formats custom white-label domains into escaped Markdown with zero owner PII. */
export function mapWhiteLabelDomainsToRag(items: readonly WhiteLabelDomainWire[]): string {
  const lines: string[] = [
    '# White-Label Custom Domains',
    '',
    `Total domains: ${items.length}`,
    '',
    '| Gym | Domain | Status | SSL |',
    '| --- | --- | --- | --- |',
  ];
  for (const item of items) {
    lines.push(
      `| ${escapeMd(item.gymName)} | ${escapeMd(item.domain)} | ${item.status} | ${item.sslStatus} |`,
    );
  }
  return lines.join('\n');
}
