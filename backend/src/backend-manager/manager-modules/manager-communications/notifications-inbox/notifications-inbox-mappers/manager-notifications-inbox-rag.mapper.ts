// RESPONSIBILITY: Local zero-dependency Markdown RAG formatters for notifications-inbox GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import type {
  NotifInboxKpiWire,
  NotifInboxListPayload,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';

/** Formats notifications inbox list into token-efficient Markdown bullets. */
export function mapNotifsInboxListToRag(payload: NotifInboxListPayload): string {
  if (payload.notifications.length === 0) {
    return '# Notifications Inbox\n\nNo notifications found.';
  }
  const lines = payload.notifications.map(
    (n) => `- **[${n.priority}/${n.status}] ${n.title}** | At: ${n.createdAt} | ${n.message}`,
  );
  return `# Notifications Inbox (${payload.notifications.length} of ${payload.total})\n\n${lines.join('\n')}`;
}

/** Formats notification inbox KPI summary into Markdown. */
export function mapNotifsInboxKpisToRag(kpi: NotifInboxKpiWire): string {
  return [
    '# Notification Inbox KPIs',
    '',
    `- Total: ${kpi.total}`,
    `- Unread: ${kpi.unread}`,
    `- High Priority: ${kpi.highPriority}`,
    `- Today: ${kpi.todayCount}`,
  ].join('\n');
}
