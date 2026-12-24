// RESPONSIBILITY: Internal raw row, audit/event payload, and canonical API response types for communication-notices-and-announcements.
// FLOW: Repos -> Mappers -> Services -> Controllers.

import type {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementStatus,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface RawAnnouncementRow {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly priority: AnnouncementPriority;
  readonly status: AnnouncementStatus;
  readonly audience: string[];
  readonly target_branch_ids: string[];
  readonly branch_names: string[];
  readonly published_at: Date | string | null;
  readonly expires_at: Date | string | null;
  readonly is_pinned: boolean;
  readonly view_count: number;
  readonly acknowledged_count: number;
  readonly created_by_name: string | null;
  readonly created_at: Date | string;
}

export interface RawAnnouncementKpiRow {
  readonly total: number;
  readonly active: number;
  readonly scheduled: number;
  readonly expired: number;
  readonly draft: number;
  readonly total_views: string;
  readonly pinned: number;
}

export interface AnnouncementItemDto {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly priority: AnnouncementPriority;
  readonly status: AnnouncementStatus;
  readonly audience: AnnouncementAudience[];
  readonly gymIds: string[];
  readonly gymNames: string[];
  readonly publishedAt: string | null;
  readonly expiresAt: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly viewCount: number;
  readonly acknowledgedCount: number;
  readonly isPinned: boolean;
}

export interface AnnouncementKpiDto {
  readonly total: number;
  readonly active: number;
  readonly scheduled: number;
  readonly expired: number;
  readonly draft: number;
  readonly totalViews: number;
  readonly pinned: number;
}

export interface AnnouncementListResult {
  readonly success: true;
  readonly message: string;
  readonly data: AnnouncementItemDto[];
  readonly meta: PaginationMeta;
  readonly requestId: string;
}

export type AnnouncementSingleResult = {
  readonly success: true;
  readonly message: string;
  readonly data: AnnouncementItemDto;
  readonly requestId: string;
};

export interface AnnouncementKpiResult {
  readonly success: true;
  readonly message: string;
  readonly data: AnnouncementKpiDto;
  readonly requestId: string;
}

export type AnnouncementDeleteResult = {
  readonly success: true;
  readonly message: string;
  readonly data: null;
  readonly requestId: string;
};

export interface AnnouncementWritePayload {
  readonly gymId: string;
  readonly primaryBranchId: string | null;
  readonly title: string;
  readonly body: string;
  readonly priority: AnnouncementPriority;
  readonly status: AnnouncementStatus;
  readonly audience: AnnouncementAudience[];
  readonly targetBranchIds: string[];
  readonly publishedAt: Date;
  readonly expiresAt: Date;
  readonly isPinned: boolean;
  readonly actorId: string;
  readonly actorName: string;
}

export interface AnnouncementAuditEventInput {
  readonly gymId: string;
  readonly branchId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown>;
}
