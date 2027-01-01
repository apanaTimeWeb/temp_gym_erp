// RESPONSIBILITY: Pure mappers converting SQL recipient rows and ORM campaign entities to frontend wire DTOs (Rules 34, 95, 109).
// FLOW: QueryService/Orchestrator -> Mapper -> ApiSuccess<T> payload.

import { COMPOSE_DEFAULTS } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';
import {
  toChannelWire,
  toSegmentWire,
  toStatusWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-domain/manager-communications-compose.domain';

import type { ManagerCampaignEntity } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-campaign.entity';
import type {
  CommCampaignWire,
  CommRecipientWire,
  SegmentRecipientDbRow,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';

/** Maps a segment recipient SQL row into canonical wire DTO preserving integer minor units (Rule 109). */
export function toCommRecipientWire(row: SegmentRecipientDbRow): CommRecipientWire {
  const pendingMinor = Math.max(0, Math.trunc(Number(row.pending_amount_minor) || 0));
  return {
    memberId: row.member_id,
    name: row.name,
    phone: row.phone,
    email: row.email ?? '',
    status: row.status,
    expiryDate: row.expiry_date ? String(row.expiry_date).slice(0, 10) : '',
    pendingAmount: pendingMinor,
    pendingAmountMinor: pendingMinor,
    currency: (row.currency || COMPOSE_DEFAULTS.CURRENCY).toUpperCase(),
  };
}

/** Maps a persisted ManagerCampaignEntity to canonical frontend CommCampaign wire schema. */
export function toCommCampaignWire(entity: ManagerCampaignEntity): CommCampaignWire {
  return {
    id: entity.id,
    title: entity.title,
    channel: toChannelWire(entity.channel),
    segment: toSegmentWire(entity.segment),
    segmentLabel: entity.segmentLabel,
    message: entity.message,
    ...(entity.subject ? { subject: entity.subject } : {}),
    recipientCount: entity.recipientCount,
    sentCount: entity.sentCount,
    status: toStatusWire(entity.status),
    sentAt: entity.sentAt.toISOString(),
    sentBy: entity.sentByName,
    failedCount: entity.failedCount,
    deliveredCount: entity.deliveredCount,
    ...(entity.scheduledAt ? { scheduledAt: entity.scheduledAt.toISOString() } : {}),
  };
}
