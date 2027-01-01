// RESPONSIBILITY: Rule 117 Markdown RAG projection for GET /api/v1/admin/notifications (zero cross-user data/secrets).
// FLOW: QueryController @RagResponse -> Markdown summary.

import type { NotificationItemDto } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-types/admin-communication-notifications-center.types';

export function mapNotificationsToRag(items: NotificationItemDto[]): string {
  if (items.length === 0) {
    return '# Notifications\n\nNo notifications match the current filter.';
  }
  const rows = items.map(
    (n) => `| ${n.read ? 'READ' : 'UNREAD'} | ${n.severity} | ${n.title.replace(/\|/g, ' ')} | ${n.createdAt} |`,
  );
  return ['# Notifications', '', '| State | Severity | Title | Created At |', '|---|---|---|---|', ...rows].join('\n');
}
