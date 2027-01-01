// RESPONSIBILITY: Pure enum translators, segment validator, and date-window helpers with ZERO ORM imports (Rules 34, 71, 95).
// FLOW: DTOs/Mappers/Services -> pure domain helpers.

import { COMPOSE_SEGMENT_WIRE_VALUES } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';

import type {
  ComposeChannelWire,
  ComposeSegmentWire,
  ComposeStatusWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';

const SEGMENT_SET = new Set<string>(COMPOSE_SEGMENT_WIRE_VALUES);

export type ManagerCampaignChannelCode = 'WHATSAPP' | 'EMAIL';
export type ManagerCampaignSegmentCode =
  | 'ALL_ACTIVE'
  | 'EXPIRING_7_DAYS'
  | 'EXPIRING_30_DAYS'
  | 'EXPIRED'
  | 'PENDING_PAYMENT'
  | 'CUSTOM';
export type ManagerCampaignStatusCode = 'SENT' | 'PARTIAL' | 'FAILED' | 'SCHEDULED';

/** Validates and returns typed segment literal, or null if unsupported. */
export function parseComposeSegment(raw: string): ComposeSegmentWire | null {
  const normalized = raw.trim().toLowerCase();
  return SEGMENT_SET.has(normalized) ? (normalized as ComposeSegmentWire) : null;
}

/** Maps frontend channel wire literal to Rule 95 DB enum code. */
export function toChannelCode(channel: ComposeChannelWire): ManagerCampaignChannelCode {
  return channel === 'email' ? 'EMAIL' : 'WHATSAPP';
}

/** Maps Rule 95 DB channel code to frontend wire literal. */
export function toChannelWire(channel: ManagerCampaignChannelCode): ComposeChannelWire {
  return channel === 'EMAIL' ? 'email' : 'whatsapp';
}

/** Maps frontend segment wire literal to Rule 95 DB enum code. */
export function toSegmentCode(segment: ComposeSegmentWire): ManagerCampaignSegmentCode {
  if (segment === 'expiring_7_days') return 'EXPIRING_7_DAYS';
  if (segment === 'expiring_30_days') return 'EXPIRING_30_DAYS';
  if (segment === 'expired') return 'EXPIRED';
  if (segment === 'pending_payment') return 'PENDING_PAYMENT';
  if (segment === 'custom') return 'CUSTOM';
  return 'ALL_ACTIVE';
}

/** Maps Rule 95 DB segment code to frontend wire literal. */
export function toSegmentWire(segment: ManagerCampaignSegmentCode): ComposeSegmentWire {
  if (segment === 'EXPIRING_7_DAYS') return 'expiring_7_days';
  if (segment === 'EXPIRING_30_DAYS') return 'expiring_30_days';
  if (segment === 'EXPIRED') return 'expired';
  if (segment === 'PENDING_PAYMENT') return 'pending_payment';
  if (segment === 'CUSTOM') return 'custom';
  return 'all_active';
}

/** Maps Rule 95 DB status code to frontend wire literal. */
export function toStatusWire(status: ManagerCampaignStatusCode): ComposeStatusWire {
  if (status === 'SENT') return 'sent';
  if (status === 'PARTIAL') return 'partial';
  if (status === 'FAILED') return 'failed';
  return 'scheduled';
}

/** Adds whole calendar days to a civil YYYY-MM-DD string in UTC without local-TZ drift. */
export function addDaysToCivilDate(civilDate: string, days: number): string {
  const baseMs = Date.parse(`${civilDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(baseMs)) return civilDate.slice(0, 10);
  const next = new Date(baseMs + days * 86_400_000);
  return next.toISOString().slice(0, 10);
}
