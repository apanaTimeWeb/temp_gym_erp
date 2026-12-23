// RESPONSIBILITY: Local PII-free Markdown projection for GET /superadmin/messaging/notifications?format=rag (Rule 117).
// FLOW: @RagResponse(mapNotificationsToRag) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type { NotificationWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';

function safeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

/**
 * Projects user notifications into a compact PII-free Markdown table (no user_id exposure).
 * @param items - Wire notification items returned by QueryService.
 * @returns Markdown string for RAG/LLM consumption.
 */
export function mapNotificationsToRag(items: NotificationWireItem[]): string {
  if (!Array.isArray(items) || items.length === 0) {
    return '# Superadmin Notifications\n\nNo notifications matched the supplied filters.';
  }
  const lines = [
    '# Superadmin Notifications',
    '',
    '| Type | Title | Read | Created At |',
    '| --- | --- | --- | --- |',
  ];
  for (const item of items) {
    lines.push(
      `| ${item.type} | ${safeCell(item.title)} | ${item.read ? 'Yes' : 'No'} | ${item.createdAt} |`,
    );
  }
  return lines.join('\n');
}
