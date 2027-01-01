// RESPONSIBILITY: Translates tenant picker rows and delivery receipts into PII-free truthful wire payloads (Rules 35, 80, 113).
// FLOW: QueryService / OrchestratorService -> pure mappers -> FE Zod response schemas.

import { mapDbDeliveryStatusToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain';
import { mapBroadcastRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns.mapper';

import type {
  BroadcastDeliveryResultWireItem,
  BroadcastTenantWireItem,
  RawBroadcastDeliveryRow,
  RawBroadcastRow,
  RawBroadcastTenantRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/**
 * Projects one platform_gyms row into a minimal PII-free picker item (ownerName & phone omitted).
 * @param row - Minimal SQL row from platform_gyms.
 * @returns Tenant picker wire item.
 */
export function mapBroadcastTenantToWire(row: RawBroadcastTenantRow): BroadcastTenantWireItem {
  return { id: row.id, name: row.gym_name, plan: row.plan_label };
}

/**
 * Maps a persisted delivery receipt row + updated campaign row into a truthful delivery response.
 * @param broadcastRow - Updated platform_broadcasts SQL row.
 * @param deliveryRow - Inserted or existing platform_broadcast_deliveries SQL row.
 * @returns Delivery result keeping SENT/PENDING truthful until confirmed DELIVERED.
 */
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
