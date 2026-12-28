// RESPONSIBILITY: Pure mappers converting SQL campaign history and KPI rows into frontend wire DTOs (Rules 34, 95).
// FLOW: QueryService -> Mapper -> ApiSuccess<T> payload.

import { HISTORY_DEFAULTS } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-constants/manager-communications-history.constants';
import {
  toHistoryWireChannel,
  toHistoryWireSegment,
  toHistoryWireStatus,
  toNonNegativeInt,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-domain/manager-communications-history.domain';

import type {
  HistoryCampaignDbRow,
  HistoryCampaignWire,
  HistoryKpiDbRow,
  HistoryKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Maps a SQL manager_campaigns row into canonical frontend CommCampaign wire schema. */
export function toHistoryCampaignWire(row: HistoryCampaignDbRow): HistoryCampaignWire {
  return {
    id: row.id,
    title: row.title,
    channel: toHistoryWireChannel(row.channel),
    segment: toHistoryWireSegment(row.segment),
    segmentLabel: row.segment_label,
    message: row.message,
    ...(row.subject ? { subject: row.subject } : {}),
    recipientCount: toNonNegativeInt(row.recipient_count),
    sentCount: toNonNegativeInt(row.sent_count),
    status: toHistoryWireStatus(row.status),
    sentAt: toIsoString(row.sent_at),
    sentBy: row.sent_by_name || HISTORY_DEFAULTS.SENDER_LABEL,
    failedCount: toNonNegativeInt(row.failed_count),
    deliveredCount: toNonNegativeInt(row.delivered_count),
    ...(row.scheduled_at ? { scheduledAt: toIsoString(row.scheduled_at) } : {}),
  };
}

/** Maps aggregate SQL KPI row into non-negative integer counts (zero fake fallbacks). */
export function toHistoryKpiWire(row: HistoryKpiDbRow | undefined): HistoryKpiWire {
  return {
    totalSent: toNonNegativeInt(row?.total_sent),
    whatsappSent: toNonNegativeInt(row?.whatsapp_sent),
    emailSent: toNonNegativeInt(row?.email_sent),
    campaignsThisMonth: toNonNegativeInt(row?.campaigns_this_month),
  };
}
