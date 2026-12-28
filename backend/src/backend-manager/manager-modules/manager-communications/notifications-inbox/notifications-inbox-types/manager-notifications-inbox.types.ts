// RESPONSIBILITY: Declares TypeScript domain, wire, SQL row, and audit contracts for notifications-inbox.
// FLOW: Repos -> Domain/Mappers -> Services -> Controllers -> ApiSuccess<T>.

import type { ManagerNotifsInboxEventName } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox-events.constants';
import type {
  NOTIFS_INBOX_PRIORITY_VALUES,
  NOTIFS_INBOX_STATUS_VALUES,
  NOTIFS_INBOX_TYPE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export type NotifTypeWire = (typeof NOTIFS_INBOX_TYPE_VALUES)[number];
export type NotifPriorityWire = (typeof NOTIFS_INBOX_PRIORITY_VALUES)[number];
export type NotifStatusWire = (typeof NOTIFS_INBOX_STATUS_VALUES)[number];

/** Raw SQL row shape returned by TENANT_DB.notifications queries. */
export interface NotifInboxDbRow {
  id: string;
  title: string;
  body: string;
  severity: string;
  created_at: Date | string;
  read_at: Date | string | null;
}

/** Raw SQL row shape returned by KPI aggregate query. */
export interface NotifInboxKpiDbRow {
  total: number | string;
  unread: number | string;
  high_priority: number | string;
  today_count: number | string;
}

/** Wire DTO matching frontend notificationSchema 1:1. */
export interface NotifInboxWire {
  id: string;
  type: NotifTypeWire;
  priority: NotifPriorityWire;
  status: NotifStatusWire;
  title: string;
  message: string;
  memberId: string | null;
  memberName: string | null;
  createdAt: string;
  readAt: string | null;
}

/** Wire DTO matching frontend notificationKpiSchema 1:1. */
export interface NotifInboxKpiWire {
  total: number;
  unread: number;
  highPriority: number;
  todayCount: number;
}

/** Paginated list payload matching frontend z.object({ notifications, total }). */
export interface NotifInboxListPayload {
  notifications: NotifInboxWire[];
  total: number;
}

/** Service list response preserving object payload + top-level PaginationMeta. */
export interface NotifInboxListServiceResult {
  data: NotifInboxListPayload;
  meta: PaginationMeta;
}

/** Raw SQL query parameters passed to ReadRepository. */
export interface NotifInboxFilterParams {
  gymId: string;
  branchId: string;
  recipientUserId: string;
  search?: string;
  type?: NotifTypeWire;
  priority?: NotifPriorityWire;
  status?: NotifStatusWire;
  page: number;
  limit: number;
}

/** Atomic audit + outbox payload recorded on read/read-all/dismiss mutations. */
export interface NotifInboxAuditEventInput {
  eventName: ManagerNotifsInboxEventName;
  gymId: string;
  branchId: string | null;
  aggregateId: string;
  actorId: string;
  actorRole: string;
  correlationId: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown>;
  eventPayload: Record<string, unknown>;
}
