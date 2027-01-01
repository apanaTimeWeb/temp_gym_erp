// RESPONSIBILITY: Pure mappers projecting TENANT_DB announcement & KPI rows into canonical FE-compatible DTOs.
// FLOW: QueryService/Orchestrator -> mapAnnouncementRow() / mapAnnouncementKpis().

import type {
  AnnouncementAudience,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';
import type {
  AnnouncementItemDto,
  AnnouncementKpiDto,
  RawAnnouncementKpiRow,
  RawAnnouncementRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-types/admin-communication-notices-and-announcements.types';

function toIsoOrNull(val: Date | string | null): string | null {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString();
}

export function mapAnnouncementRow(row: RawAnnouncementRow): AnnouncementItemDto {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    priority: row.priority,
    status: row.status,
    audience: (row.audience ?? []) as AnnouncementAudience[],
    gymIds: row.target_branch_ids ?? [],
    gymNames: row.branch_names ?? [],
    publishedAt: toIsoOrNull(row.published_at),
    expiresAt: toIsoOrNull(row.expires_at),
    createdBy: row.created_by_name ?? 'Admin',
    createdAt: toIsoOrNull(row.created_at) ?? new Date(0).toISOString(),
    viewCount: Number(row.view_count ?? 0),
    acknowledgedCount: Number(row.acknowledged_count ?? 0),
    isPinned: Boolean(row.is_pinned),
  };
}

export function mapAnnouncementKpis(row: RawAnnouncementKpiRow | undefined): AnnouncementKpiDto {
  return {
    total: Number(row?.total ?? 0),
    active: Number(row?.active ?? 0),
    scheduled: Number(row?.scheduled ?? 0),
    expired: Number(row?.expired ?? 0),
    draft: Number(row?.draft ?? 0),
    totalViews: Number(row?.total_views ?? 0),
    pinned: Number(row?.pinned ?? 0),
  };
}
