// RESPONSIBILITY: Pure domain rules for broadcast status mapping, target parsing, schedule checks, and SQL escaping (Rules 46, 113).
// FLOW: DTOs/Repositories/Mappers -> pure side-effect-free helpers.

import {
  BROADCAST_AUDIENCE_VALUES,
  SUPERADMIN_BROADCASTS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import { SuperadminBroadcastInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions';

import type {
  BroadcastAudience,
  BroadcastDeliveryWireStatus,
  BroadcastWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

/** Maps DB plat_bcast_status_enum into the 3 statuses accepted by FE BroadcastStatusSchema. */
export function mapDbBroadcastStatusToWire(rawStatus: string): BroadcastWireStatus {
  const upper = rawStatus.toUpperCase();
  if (upper === 'SENT') return 'SENT';
  if (upper === 'SCHEDULED' || upper === 'SENDING') return 'SCHEDULED';
  return 'DRAFT';
}

/** Truthfully maps DB delivery_status (SENT without confirmation stays PENDING until delivered). */
export function mapDbDeliveryStatusToWire(rawStatus: string): BroadcastDeliveryWireStatus {
  const upper = rawStatus.toUpperCase();
  if (upper === 'DELIVERED') return 'DELIVERED';
  if (upper === 'FAILED') return 'FAILED';
  return 'PENDING';
}

/** Escapes PostgreSQL LIKE/ILIKE metacharacters preventing wildcard DoS. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Normalizes JSONB target_gym_ids values into a deduplicated string array. */
export function parseTargetGymIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  }
  return result;
}

/** Resolves stored audience safely to the canonical enum union. */
export function resolveBroadcastAudience(raw: string | undefined | null): BroadcastAudience {
  if (raw && (BROADCAST_AUDIENCE_VALUES as readonly string[]).includes(raw.toUpperCase())) {
    return raw.toUpperCase() as BroadcastAudience;
  }
  return SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_AUDIENCE;
}

/** Normalizes blank '' scheduledDate from FE defaultValues into undefined so ISO8601 validation stays clean. */
export function normalizeOptionalIsoInput(value: unknown): unknown {
  if (value === null) return null;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

const ISO_DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function parseStrictScheduledDate(raw: string): Date | null {
  const match = ISO_DATE_PREFIX_RE.exec(raw.trim());
  if (!match) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const civilCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    civilCheck.getUTCFullYear() !== year ||
    civilCheck.getUTCMonth() + 1 !== month ||
    civilCheck.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
}

/** Enforces that SCHEDULED broadcasts carry a valid real-calendar timestamp and parses ISO input safely. */
export function resolveScheduledAtForWrite(
  status: BroadcastWireStatus,
  scheduledDate: string | null | undefined,
): Date | null {
  if (status === 'SCHEDULED') {
    if (!scheduledDate) {
      throw new SuperadminBroadcastInvalidPayloadException(
        'A valid scheduledDate is required when status is SCHEDULED.',
      );
    }
    const parsed = parseStrictScheduledDate(scheduledDate);
    if (!parsed) {
      throw new SuperadminBroadcastInvalidPayloadException('Invalid scheduledDate timestamp.');
    }
    if (parsed.getTime() < Date.now() - 60_000) {
      throw new SuperadminBroadcastInvalidPayloadException('scheduledDate cannot be in the past.');
    }
    return parsed;
  }
  if (!scheduledDate) return null;
  const parsed = parseStrictScheduledDate(scheduledDate);
  if (!parsed) {
    throw new SuperadminBroadcastInvalidPayloadException('Invalid scheduledDate timestamp.');
  }
  return parsed;
}

/** Computes total intended recipient count without inventing fake numbers. */
export function computeTotalRecipients(targetGymIds: string[], activeGymsCount: number): number {
  if (targetGymIds.length > 0) return targetGymIds.length;
  return Math.max(0, activeGymsCount);
}
