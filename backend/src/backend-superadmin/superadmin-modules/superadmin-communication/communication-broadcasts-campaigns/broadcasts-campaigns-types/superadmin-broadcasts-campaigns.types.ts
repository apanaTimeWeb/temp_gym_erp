// RESPONSIBILITY: Defines TypeScript DB-row, wire-response, and audit types for communication-broadcasts-campaigns.
// FLOW: Repositories -> Mappers -> Services -> Controllers -> FE BroadcastResponseSchema & DeliveryResultSchema.

import type {
  BROADCAST_AUDIENCE_VALUES,
  BROADCAST_CHANNEL_VALUES,
  BROADCAST_STATUS_FILTERS,
  BROADCAST_WIRE_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';

export type BroadcastWireStatus = (typeof BROADCAST_WIRE_STATUSES)[number];
export type BroadcastStatusFilter = (typeof BROADCAST_STATUS_FILTERS)[number];
export type BroadcastChannel = (typeof BROADCAST_CHANNEL_VALUES)[number];
export type BroadcastAudience = (typeof BROADCAST_AUDIENCE_VALUES)[number];
export type BroadcastDeliveryWireStatus = 'PENDING' | 'DELIVERED' | 'FAILED';

/** Raw row returned by SQL queries on platform_broadcasts joined with aggregated delivery counts. */
export interface RawBroadcastRow {
  id: string;
  title: string;
  body: string;
  channel: string;
  status: string;
  audience: string;
  target_gym_ids: unknown;
  scheduled_at: Date | string | null;
  sent_at: Date | string | null;
  delivered_count: number | string;
  failed_count: number | string;
  active_gyms_count: number | string;
  created_at: Date | string;
  updated_at: Date | string;
}

/** Minimal PII-free tenant picker projection from platform_gyms. */
export interface RawBroadcastTenantRow {
  id: string;
  gym_name: string;
  plan_label: string;
}

/** Persisted delivery row subset returned from platform_broadcast_deliveries. */
export interface RawBroadcastDeliveryRow {
  id: string;
  broadcast_id: string;
  gym_id: string;
  delivery_status: string;
  sent_at: Date | string | null;
  created_at: Date | string;
}

/** Wire payload matching FE BroadcastResponseSchema 1:1. */
export interface BroadcastWireItem {
  id: string;
  title: string;
  content: string;
  status: BroadcastWireStatus;
  targetGymIds: string[];
  scheduledDate: string | null;
  sentDate: string | null;
  totalRecipients: number;
  deliveredCount: number;
  failedCount: number;
  audience: BroadcastAudience;
}

/** PII-free tenant picker wire item matching FE SuperadminCommunicationBroadcastsTenantSchema. */
export interface BroadcastTenantWireItem {
  id: string;
  name: string;
  plan: string;
}

/** Recipient count payload matching FE SuperadminCommunicationBroadcastsRecipientCountResponseSchema. */
export interface BroadcastRecipientCountWireItem {
  count: number;
}

/** Delivery queue result payload matching FE SuperadminBroadcastDeliveryResultSchema. */
export interface BroadcastDeliveryResultWireItem {
  broadcast: BroadcastWireItem;
  recipientId: string;
  deliveryStatus: BroadcastDeliveryWireStatus;
  deliveredAt: string | null;
}

/** Pure domain model separating persistence rows from wire DTOs (Rule 89). */
export interface BroadcastDomainModel {
  id: string;
  title: string;
  content: string;
  channel: BroadcastChannel;
  status: BroadcastWireStatus;
  audience: BroadcastAudience;
  targetGymIds: string[];
  scheduledAt: Date | null;
  sentAt: Date | null;
  totalRecipients: number;
  deliveredCount: number;
  failedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Request-scoped audit attribution bundle passed to write repositories. */
export interface BroadcastAuditMeta {
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}
