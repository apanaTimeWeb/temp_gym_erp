// RESPONSIBILITY: Maps MASTER_DB broadcast and tenant rows into PII-free FE wire payloads (Rules 10, 113).
// FLOW: Repositories/Services -> pure mapping functions -> BroadcastResponseSchema & DeliveryResultSchema.

import {
  computeTotalRecipients,
  mapDbBroadcastStatusToWire,
  mapDbDeliveryStatusToWire,
  parseTargetGymIds,
  resolveBroadcastAudience,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain';

import type {
  BroadcastDeliveryResultWireItem,
  BroadcastTenantWireItem,
  BroadcastWireItem,
  RawBroadcastDeliveryRow,
  RawBroadcastRow,
  RawBroadcastTenantRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Projects one platform_broadcasts SQL row into the exact FE BroadcastResponseSchema shape. */
export function mapBroadcastRowToWire(row: RawBroadcastRow): BroadcastWireItem {
  const targetGymIds = parseTargetGymIds(row.target_gym_ids);
  const activeGymsCount = Number(row.active_gyms_count ?? 0);
  return {
    id: row.id,
    title: row.title,
    content: row.body,
    status: mapDbBroadcastStatusToWire(row.status),
    targetGymIds,
    scheduledDate: toIsoOrNull(row.scheduled_at),
    sentDate: toIsoOrNull(row.sent_at),
    totalRecipients: computeTotalRecipients(targetGymIds, activeGymsCount),
    deliveredCount: Math.max(0, Number(row.delivered_count ?? 0)),
    failedCount: Math.max(0, Number(row.failed_count ?? 0)),
    audience: resolveBroadcastAudience(row.audience),
  };
}

/** Projects one platform_gyms row into a minimal PII-free picker item (ownerName & phone omitted). */
export function mapBroadcastTenantToWire(row: RawBroadcastTenantRow): BroadcastTenantWireItem {
  return {
    id: row.id,
    name: row.gym_name,
    plan: row.plan_label,
  };
}

/** Maps a persisted delivery receipt row + updated campaign row into a truthful delivery response. */
export function mapDeliveryResultToWire(
  broadcastRow: RawBroadcastRow,
  deliveryRow: RawBroadcastDeliveryRow,
): BroadcastDeliveryResultWireItem {
  const deliveryStatus = mapDbDeliveryStatusToWire(deliveryRow.delivery_status);
  return {
    broadcast: mapBroadcastRowToWire(broadcastRow),
    recipientId: deliveryRow.gym_id,
    deliveryStatus,
    deliveredAt: deliveryStatus === 'DELIVERED' ? toIsoOrNull(deliveryRow.sent_at) : null,
  };
}
