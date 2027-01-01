// RESPONSIBILITY: Rule 117 Markdown RAG projection for GET /api/v1/admin/announcements (zero raw secrets/PII).
// FLOW: QueryController @RagResponse -> Markdown summary.

import type { AnnouncementItemDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-types/admin-communication-notices-and-announcements.types';

export function mapAnnouncementsToRag(items: AnnouncementItemDto[]): string {
  if (items.length === 0) {
    return '# Announcements\n\nNo announcements match the current filters.';
  }
  const rows = items.map(
    (a) => `| ${a.isPinned ? 'PINNED' : 'NORMAL'} | ${a.priority} | ${a.status} | ${a.title.replace(/\|/g, ' ')} | ${a.viewCount} |`,
  );
  return ['# Announcements', '', '| Pin | Priority | Status | Title | Views |', '|---|---|---|---|---|', ...rows].join('\n');
}
