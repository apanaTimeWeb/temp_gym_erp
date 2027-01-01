// RESPONSIBILITY: Local PII-free Markdown projection for GET /superadmin/messaging/messages?format=rag (Rule 117).
// FLOW: @RagResponse(mapMessagesToRag) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type { TenantMessageWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';

function safeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

/**
 * Projects tenant messaging rows into a compact PII-free Markdown table (no recipient email/phone).
 * @param items - Wire message items returned by QueryService.
 * @returns Markdown string for RAG/LLM consumption.
 */
export function mapMessagesToRag(items: TenantMessageWireItem[]): string {
  if (!Array.isArray(items) || items.length === 0) {
    return '# Superadmin Messaging Center\n\nNo messages matched the supplied filters.';
  }
  const lines = [
    '# Superadmin Messaging Center',
    '',
    '| Tenant | Channel | Subject | Status | Sent At |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const item of items) {
    lines.push(
      `| ${safeCell(item.tenantName)} | ${item.channel} | ${safeCell(item.subject)} | ${item.status} | ${item.sentAt ?? '-'} |`,
    );
  }
  return lines.join('\n');
}
