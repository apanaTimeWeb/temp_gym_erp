// RESPONSIBILITY: Declares TypeScript domain, wire, SQL row, and query filter contracts for communications-history.
// FLOW: ReadRepo -> Domain/Mappers -> QueryService -> QueryController -> ApiSuccess<T>.

import type {
  HISTORY_CHANNEL_FILTER_VALUES,
  HISTORY_WIRE_CHANNEL_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-constants/manager-communications-history.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export type HistoryChannelFilter = (typeof HISTORY_CHANNEL_FILTER_VALUES)[number];
export type HistoryWireChannel = (typeof HISTORY_WIRE_CHANNEL_VALUES)[number];
export type HistoryWireSegment =
  | 'all_active'
  | 'expiring_7_days'
  | 'expiring_30_days'
  | 'expired'
  | 'pending_payment'
  | 'custom';
export type HistoryWireStatus = 'sent' | 'failed' | 'partial' | 'scheduled';

/** Raw SQL row returned by authorized read-only query on TENANT_DB.manager_campaigns. */
export interface HistoryCampaignDbRow {
  id: string;
  title: string;
  channel: string;
  segment: string;
  segment_label: string;
  subject: string | null;
  message: string;
  status: string;
  recipient_count: number | string;
  sent_count: number | string;
  delivered_count: number | string;
  failed_count: number | string;
  sent_by_name: string;
  sent_at: Date | string;
  scheduled_at: Date | string | null;
}

/** Raw SQL row returned by KPI aggregate query on TENANT_DB.manager_campaigns. */
export interface HistoryKpiDbRow {
  total_sent: number | string;
  whatsapp_sent: number | string;
  email_sent: number | string;
  campaigns_this_month: number | string;
}

/** Wire DTO matching frontend commCampaignSchema 1:1. */
export interface HistoryCampaignWire {
  id: string;
  title: string;
  channel: HistoryWireChannel;
  segment: HistoryWireSegment;
  segmentLabel: string;
  message: string;
  subject?: string;
  recipientCount: number;
  sentCount: number;
  status: HistoryWireStatus;
  sentAt: string;
  sentBy: string;
  failedCount: number;
  deliveredCount: number;
  scheduledAt?: string;
}

/** Wire DTO matching frontend commKPIDataSchema 1:1. */
export interface HistoryKpiWire {
  totalSent: number;
  whatsappSent: number;
  emailSent: number;
  campaignsThisMonth: number;
}

/** Paginated list payload matching frontend z.object({ campaigns, total }). */
export interface HistoryCampaignsListPayload {
  campaigns: HistoryCampaignWire[];
  total: number;
}

/** Service list response preserving object payload + top-level PaginationMeta. */
export interface HistoryCampaignsListServiceResult {
  data: HistoryCampaignsListPayload;
  meta: PaginationMeta;
}

/** Raw SQL query parameters passed to ReadRepository. */
export interface HistoryCampaignsFilterParams {
  gymId: string;
  branchId: string;
  search?: string;
  channel?: HistoryChannelFilter;
  page: number;
  limit: number;
}
