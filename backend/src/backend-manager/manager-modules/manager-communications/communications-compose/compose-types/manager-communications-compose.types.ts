// RESPONSIBILITY: Declares TypeScript domain, wire, SQL row, and audit contracts for communications-compose.
// FLOW: Repos -> Domain/Mappers -> Services -> Controllers -> ApiSuccess<T>.

import type { ManagerCommComposeEventName } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose-events.constants';
import type {
  COMPOSE_CHANNEL_WIRE_VALUES,
  COMPOSE_SEGMENT_WIRE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export type ComposeChannelWire = (typeof COMPOSE_CHANNEL_WIRE_VALUES)[number];
export type ComposeSegmentWire = (typeof COMPOSE_SEGMENT_WIRE_VALUES)[number];
export type ComposeStatusWire = 'sent' | 'failed' | 'partial' | 'scheduled';

/** Raw SQL row shape returned by TENANT_DB segment recipient queries. */
export interface SegmentRecipientDbRow {
  member_id: string;
  name: string;
  phone: string;
  email: string;
  status: string;
  expiry_date: string;
  pending_amount_minor: number | string;
  currency: string;
}

/** Wire DTO matching frontend commRecipientSchema 1:1 (+ explicit Rule 109 minor-unit metadata). */
export interface CommRecipientWire {
  memberId: string;
  name: string;
  phone: string;
  email: string;
  status: string;
  expiryDate: string;
  pendingAmount: number;
  pendingAmountMinor: number;
  currency: string;
}

/** Wire DTO matching frontend commCampaignSchema 1:1. */
export interface CommCampaignWire {
  id: string;
  title: string;
  channel: ComposeChannelWire;
  segment: ComposeSegmentWire;
  segmentLabel: string;
  message: string;
  subject?: string;
  recipientCount: number;
  sentCount: number;
  status: ComposeStatusWire;
  sentAt: string;
  sentBy: string;
  failedCount: number;
  deliveredCount: number;
  scheduledAt?: string;
}

/** Service list response preserving direct array data + PaginationMeta. */
export interface SegmentRecipientsListResult {
  data: CommRecipientWire[];
  meta: PaginationMeta;
}

/** Raw SQL query parameters passed to ReadRepository. */
export interface SegmentRecipientsFilterParams {
  gymId: string;
  branchId: string;
  segment: ComposeSegmentWire;
  todayDate: string;
  page: number;
  limit: number;
}

/** Atomic audit + outbox payload recorded when queuing a campaign. */
export interface ComposeAuditEventInput {
  eventName: ManagerCommComposeEventName;
  gymId: string;
  branchId: string;
  aggregateId: string;
  actorId: string;
  actorRole: string;
  correlationId: string;
  newValue: Record<string, unknown>;
  eventPayload: Record<string, unknown>;
}
