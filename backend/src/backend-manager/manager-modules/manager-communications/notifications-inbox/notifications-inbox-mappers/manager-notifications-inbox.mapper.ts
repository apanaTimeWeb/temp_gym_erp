// RESPONSIBILITY: Pure mappers converting TENANT_DB.notifications SQL rows into frontend wire DTOs (Rules 34, 95).
// FLOW: QueryService -> Mapper -> ApiSuccess<T> payload.

import { NOTIFS_INBOX_DEFAULTS } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';
import {
  severityToPriority,
  toNonNegativeInt,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-domain/manager-notifications-inbox.domain';

import type {
  NotifInboxDbRow,
  NotifInboxKpiDbRow,
  NotifInboxKpiWire,
  NotifInboxWire,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Maps a TENANT_DB.notifications row into frontend notificationSchema 1:1. */
export function toNotifInboxWire(row: NotifInboxDbRow): NotifInboxWire {
  const readAt = row.read_at ? toIsoString(row.read_at) : null;
  return {
    id: row.id,
    // CONTRACT_MISSING: TENANT_DB.notifications lacks type/member_id/member_name columns.
    type: NOTIFS_INBOX_DEFAULTS.DEFAULT_TYPE,
    priority: severityToPriority(row.severity),
    status: readAt !== null ? 'READ' : 'UNREAD',
    title: row.title,
    message: row.body,
    memberId: null,
    memberName: null,
    createdAt: toIsoString(row.created_at),
    readAt,
  };
}

/** Maps aggregate SQL KPI row into non-negative integer counts. */
export function toNotifInboxKpiWire(row: NotifInboxKpiDbRow | undefined): NotifInboxKpiWire {
  return {
    total: toNonNegativeInt(row?.total),
    unread: toNonNegativeInt(row?.unread),
    highPriority: toNonNegativeInt(row?.high_priority),
    todayCount: toNonNegativeInt(row?.today_count),
  };
}
