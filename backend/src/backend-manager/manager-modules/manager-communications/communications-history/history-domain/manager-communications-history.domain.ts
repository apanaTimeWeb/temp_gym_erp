// RESPONSIBILITY: Pure enum translators and query filter normalizers with ZERO ORM imports (Rules 34, 95).
// FLOW: DTOs/Mappers/Repositories -> pure domain helpers.

import type {
  HistoryChannelFilter,
  HistoryWireChannel,
  HistoryWireSegment,
  HistoryWireStatus,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';

/** Normalizes optional trimmed search param, turning blank strings into undefined. */
export function normalizeHistorySearch(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Normalizes optional channel filter param, turning blank or 'all' into undefined. */
export function normalizeHistoryChannel(value: unknown): HistoryChannelFilter | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed === 'all') return undefined;
  return trimmed as HistoryChannelFilter;
}

/** Maps Rule 95 DB channel enum label to frontend lowercase wire value. */
export function toHistoryWireChannel(raw: string): HistoryWireChannel {
  return raw.toUpperCase() === 'EMAIL' ? 'email' : 'whatsapp';
}

/** Maps Rule 95 DB segment enum label to frontend lowercase wire value. */
export function toHistoryWireSegment(raw: string): HistoryWireSegment {
  const upper = raw.toUpperCase();
  if (upper === 'EXPIRING_7_DAYS') return 'expiring_7_days';
  if (upper === 'EXPIRING_30_DAYS') return 'expiring_30_days';
  if (upper === 'EXPIRED') return 'expired';
  if (upper === 'PENDING_PAYMENT') return 'pending_payment';
  if (upper === 'CUSTOM') return 'custom';
  return 'all_active';
}

/** Maps Rule 95 DB status enum label to frontend lowercase wire value. */
export function toHistoryWireStatus(raw: string): HistoryWireStatus {
  const upper = raw.toUpperCase();
  if (upper === 'SENT') return 'sent';
  if (upper === 'PARTIAL') return 'partial';
  if (upper === 'FAILED') return 'failed';
  return 'scheduled';
}

/** Maps channel filter string to DB enum value, or null when channel is unsupported by manager_campaigns. */
export function toDbChannelFilter(channel: HistoryChannelFilter): 'WHATSAPP' | 'EMAIL' | null {
  if (channel === 'whatsapp') return 'WHATSAPP';
  if (channel === 'email') return 'EMAIL';
  return null;
}

/** Safely converts SQL numeric/bigint strings into non-negative integers. */
export function toNonNegativeInt(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : 0;
}
