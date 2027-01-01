// RESPONSIBILITY: Declares TypeScript domain, wire, SQL row, KPI, and audit contracts for communications-churn-recovery.
// FLOW: Repos -> Domain/Mappers -> Services -> Controllers -> ApiSuccess<T>.

import type { ManagerCommChurnRecoveryEventName } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery-events.constants';
import type {
  CHURN_REASON_WIRE_VALUES,
  WIN_BACK_CHANNEL_WIRE_VALUES,
  WIN_BACK_TIER_WIRE_VALUES,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export type ChurnReasonWire = (typeof CHURN_REASON_WIRE_VALUES)[number];
export type WinBackChannelWire = (typeof WIN_BACK_CHANNEL_WIRE_VALUES)[number];
export type WinBackTierWire = (typeof WIN_BACK_TIER_WIRE_VALUES)[number];
export type WinBackStatusWire = 'sent' | 'failed' | 'partial' | 'scheduled';

/** Raw SQL row shape returned by TENANT_DB churned-members read query. */
export interface ChurnedMemberDbRow {
  member_id: string;
  name: string;
  phone: string;
  email: string;
  plan: string;
  exit_date: string;
  recovered: boolean;
  last_contacted_at: Date | string | null;
  lifetime_value_minor: number | string;
  currency: string;
}

/** Authoritative raw member lookup row for win-back validation inside TX. */
export interface WinBackMemberLookupRow {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  status: string;
}

/** Wire DTO matching frontend churnedMemberSchema 1:1 (+ explicit Rule 109 minor-unit metadata). */
export interface ChurnedMemberWire {
  memberId: string;
  name: string;
  phone: string;
  email: string;
  plan: string;
  exitDate: string;
  daysSinceExit: number;
  reason: ChurnReasonWire;
  lastContactedAt: string | null;
  recovered: boolean;
  lifetimeValue: number;
  lifetimeValueMinor: number;
  currency: string;
}

/** Wire DTO matching frontend churnKPIDataSchema 1:1. */
export interface ChurnKpiWire {
  totalChurned: number;
  churnedThisMonth: number;
  recoveryRate: number;
  avgDaysSinceExit: number;
}

/** Wire DTO matching frontend commCampaignSchema 1:1 for POST win-back. */
export interface WinBackCampaignWire {
  id: string;
  title: string;
  channel: WinBackChannelWire;
  segment: 'expired';
  segmentLabel: string;
  message: string;
  subject?: string;
  recipientCount: number;
  sentCount: number;
  status: WinBackStatusWire;
  sentAt: string;
  sentBy: string;
  failedCount: number;
  deliveredCount: number;
  scheduledAt?: string;
}

/** Service list response preserving direct array data + PaginationMeta. */
export interface ChurnedMembersListServiceResult {
  data: ChurnedMemberWire[];
  meta: PaginationMeta;
}

/** Raw SQL filter parameters passed to ReadRepository. */
export interface ChurnedMembersFilterParams {
  gymId: string;
  branchId: string;
  search?: string;
  reason?: ChurnReasonWire;
  page: number;
  limit: number;
}

/** Atomic audit + outbox payload recorded on win-back queue write. */
export interface WinBackAuditEventInput {
  eventName: ManagerCommChurnRecoveryEventName;
  gymId: string;
  branchId: string;
  aggregateId: string;
  actorId: string;
  actorRole: string;
  correlationId: string;
  newValue: Record<string, unknown>;
  eventPayload: Record<string, unknown>;
}
