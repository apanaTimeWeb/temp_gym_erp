// RESPONSIBILITY: Local PII-free Markdown projection for GET /superadmin/broadcasts?format=rag (Rule 117).
// FLOW: @RagResponse(mapBroadcastsToRag) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type { BroadcastWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

function safeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

/** Projects broadcast campaign rows into compact PII-free Markdown table. */
export function mapBroadcastsToRag(items: BroadcastWireItem[]): string {
  if (!Array.isArray(items) || items.length === 0) {
    return '# Superadmin Broadcasts & Campaigns\n\nNo broadcasts matched the supplied filters.';
  }
  const lines = [
    '# Superadmin Broadcasts & Campaigns',
    '',
    '| Title | Status | Audience | Recipients | Delivered | Failed | Scheduled / Sent |',
    '| --- | --- | --- | ---: | ---: | ---: | --- |',
  ];
  for (const item of items) {
    const timestamp = item.sentDate ?? item.scheduledDate ?? '-';
    lines.push(
      `| ${safeCell(item.title)} | ${item.status} | ${item.audience} | ${item.totalRecipients} | ${item.deliveredCount} | ${item.failedCount} | ${timestamp} |`,
    );
  }
  return lines.join('\n');
}
