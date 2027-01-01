// RESPONSIBILITY: Translates MASTER_DB broadcast rows into pure domain models and FE wire payloads (Rules 10, 80, 89).
// FLOW: Repositories -> toDomain() -> Services -> toWire() -> Controllers -> BroadcastResponseSchema.

import {
  BROADCAST_CHANNEL_VALUES,
  SUPERADMIN_BROADCASTS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import {
  computeTotalRecipients,
  mapDbBroadcastStatusToWire,
  parseTargetGymIds,
  resolveBroadcastAudience,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain';

import type {
  BroadcastChannel,
  BroadcastDomainModel,
  BroadcastWireItem,
  RawBroadcastRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

function toDateOrNull(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  return toDateOrNull(value)?.toISOString() ?? null;
}

function toChannel(raw: string): BroadcastChannel {
  const upper = raw.toUpperCase();
  return (BROADCAST_CHANNEL_VALUES as readonly string[]).includes(upper)
    ? (upper as BroadcastChannel)
    : SUPERADMIN_BROADCASTS_LIMITS.DEFAULT_CHANNEL;
}

/**
 * Projects a raw PostgreSQL row into a framework-free BroadcastDomainModel.
 * @param row - SQL row from platform_broadcasts joined with aggregated delivery counts.
 * @returns Pure domain representation independent of TypeORM.
 */
export function mapRawBroadcastToDomain(row: RawBroadcastRow): BroadcastDomainModel {
  const targetGymIds = parseTargetGymIds(row.target_gym_ids);
  return {
    id: row.id,
    title: row.title,
    content: row.body,
    channel: toChannel(row.channel),
    status: mapDbBroadcastStatusToWire(row.status),
    audience: resolveBroadcastAudience(row.audience),
    targetGymIds,
    scheduledAt: toDateOrNull(row.scheduled_at),
    sentAt: toDateOrNull(row.sent_at),
    totalRecipients: computeTotalRecipients(targetGymIds, Number(row.active_gyms_count ?? 0)),
    deliveredCount: Math.max(0, Number(row.delivered_count ?? 0)),
    failedCount: Math.max(0, Number(row.failed_count ?? 0)),
    createdAt: toDateOrNull(row.created_at) ?? new Date(0),
    updatedAt: toDateOrNull(row.updated_at) ?? new Date(0),
  };
}

/**
 * Maps a BroadcastDomainModel into the exact FE BroadcastResponseSchema wire payload.
 * @param model - Pure broadcast domain model.
 * @returns Serialized wire payload with ISO-8601 UTC strings.
 */
export function mapBroadcastDomainToWire(model: BroadcastDomainModel): BroadcastWireItem {
  return {
    id: model.id,
    title: model.title,
    content: model.content,
    status: model.status,
    targetGymIds: model.targetGymIds,
    scheduledDate: toIsoOrNull(model.scheduledAt),
    sentDate: toIsoOrNull(model.sentAt),
    totalRecipients: model.totalRecipients,
    deliveredCount: model.deliveredCount,
    failedCount: model.failedCount,
    audience: model.audience,
  };
}

/**
 * Convenience mapper projecting a SQL row directly into BroadcastWireItem via domain model.
 * @param row - Raw SQL row from platform_broadcasts.
 * @returns Wire payload matching FE BroadcastResponseSchema.
 */
export function mapBroadcastRowToWire(row: RawBroadcastRow): BroadcastWireItem {
  return mapBroadcastDomainToWire(mapRawBroadcastToDomain(row));
}
