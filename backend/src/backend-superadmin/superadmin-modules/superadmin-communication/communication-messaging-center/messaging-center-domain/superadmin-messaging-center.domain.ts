// RESPONSIBILITY: Pure domain helpers for channel contact resolution, date boundaries, and LIKE escaping (Rules 46, 71, 92).
// FLOW: DTOs/Repositories/Mappers -> pure side-effect-free helpers.

import {
  MESSAGE_CHANNEL_VALUES,
  MESSAGE_STATUS_VALUES,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.constants';
import { SuperadminMessageInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-exceptions/superadmin-messaging-center.exceptions';

import type {
  MessageChannel,
  MessageStatus,
  RawMessagingGymTargetRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';

/** Escapes PostgreSQL LIKE/ILIKE metacharacters preventing wildcard DoS. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Parses startDate/endDate query bounds safely into UTC Date objects (endOfDay inclusive). */
export function parseDateFilterBound(raw: string | undefined, endOfDay = false): Date | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`)
    : new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new SuperadminMessageInvalidPayloadException('Invalid date filter value.');
  }
  return parsed;
}

/** Resolves stored DB channel enum safely. */
export function resolveMessageChannel(raw: string): MessageChannel {
  const upper = raw.toUpperCase();
  return (MESSAGE_CHANNEL_VALUES as readonly string[]).includes(upper)
    ? (upper as MessageChannel)
    : 'EMAIL';
}

/** Resolves stored DB status enum safely (never fabricates SENT). */
export function resolveMessageStatus(raw: string): MessageStatus {
  const upper = raw.toUpperCase();
  return (MESSAGE_STATUS_VALUES as readonly string[]).includes(upper)
    ? (upper as MessageStatus)
    : 'QUEUED';
}

/** Resolves the internal recipient destination contact from verified platform_gyms columns. */
export function resolveServerRecipient(
  gym: RawMessagingGymTargetRow,
  channel: MessageChannel,
): string {
  if (channel === 'EMAIL') {
    const email = gym.owner_email.trim().toLowerCase();
    if (!email) {
      throw new SuperadminMessageInvalidPayloadException('Tenant has no email contact configured.');
    }
    return email.slice(0, 254);
  }
  if (channel === 'SMS' || channel === 'WHATSAPP') {
    const phone = gym.phone.trim();
    if (!phone) {
      throw new SuperadminMessageInvalidPayloadException('Tenant has no phone contact configured.');
    }
    return phone.slice(0, 254);
  }
  return gym.id;
}
