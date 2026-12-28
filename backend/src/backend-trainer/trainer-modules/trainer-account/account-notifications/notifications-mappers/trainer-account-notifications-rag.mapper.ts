// RESPONSIBILITY: Local RAG Markdown projection for GET /api/v1/trainer/notifications?format=rag (Rule 117).
// FLOW: ResponseInterceptor detects @RagResponse -> mapNotificationsListToRag(data) -> text/markdown; charset=utf-8.

import type { TrainerNotificationsListWireData } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';

/** Formats paginated trainer notifications as safe Markdown (zero secrets or internal IDs beyond row reference). */
export function mapNotificationsListToRag(data: TrainerNotificationsListWireData): string {
  const header = [
    '# Trainer Notifications Inbox',
    '',
    `- **Total Matching:** ${data.total}`,
    `- **Returned On Page:** ${data.notifications.length}`,
    '',
  ];

  if (data.notifications.length === 0) {
    return [...header, 'No notifications found for the selected filters.'].join('\n');
  }

  const lines = data.notifications.map((item) => {
    const status = item.unread ? 'UNREAD' : 'READ';
    const severity =
      typeof item.metadata['severity'] === 'string' ? item.metadata['severity'] : 'INFO';
    return `- [${status}] (${item.type} / ${severity}) ${item.time}: ${item.text}`;
  });
  return [...header, ...lines].join('\n');
}
