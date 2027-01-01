// RESPONSIBILITY: PII-free escaped Markdown formatters for GET /superadmin/tickets?format=rag (Rule 117).
// FLOW: QueryController @RagResponse -> strips reporterEmail, assignee email, and message bodies.

import type { SupportTicketWire } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-types/superadmin-support-tickets.types';

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

/** Formats ticket list into escaped PII-free Markdown table. */
export function mapTicketsListToRag(items: readonly SupportTicketWire[]): string {
  const lines: string[] = [
    '# Support Tickets',
    '',
    `Total tickets on page: ${items.length}`,
    '',
    '| ID | Tenant | Subject | Status | Priority |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const item of items) {
    lines.push(
      `| ${escapeMd(item.id)} | ${escapeMd(item.tenantName ?? 'Unknown')} | ${escapeMd(item.subject)} | ${item.status} | ${item.priority} |`,
    );
  }
  return lines.join('\n');
}

/** Formats single ticket detail into escaped PII-free Markdown (excludes emails & internal notes). */
export function mapTicketDetailToRag(item: SupportTicketWire): string {
  const publicMessagesCount = (item.messages ?? []).filter((m) => !m.isInternalNote).length;
  return [
    `# Support Ticket ${escapeMd(item.id)}`,
    '',
    `- **Tenant:** ${escapeMd(item.tenantName ?? 'Unknown')}`,
    `- **Subject:** ${escapeMd(item.subject)}`,
    `- **Status:** ${item.status}`,
    `- **Priority:** ${item.priority}`,
    `- **Messages count:** ${publicMessagesCount}`,
  ].join('\n');
}
