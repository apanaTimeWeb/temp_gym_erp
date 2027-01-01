// RESPONSIBILITY: Defines TypeScript DB-row, pure domain, wire-response, and audit types for communication-messaging-center (Rule 89).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> FE TenantMessageSchema & MessagingTenantSchema.

import type {
  MESSAGE_CHANNEL_VALUES,
  MESSAGE_STATUS_VALUES,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.constants';

export type MessageChannel = (typeof MESSAGE_CHANNEL_VALUES)[number];
export type MessageStatus = (typeof MESSAGE_STATUS_VALUES)[number];

/** Raw SQL row returned by platform_messages joined with platform_gyms.gym_name (zero recipient PII). */
export interface RawPlatformMessageRow {
  id: string;
  gym_id: string;
  tenant_name: string;
  channel: string;
  subject: string;
  body: string;
  status: string;
  sent_at: Date | string | null;
  scheduled_at: Date | string | null;
  created_at: Date | string;
}

/** Minimal PII-free active gym lookup row for recipient dropdown. */
export interface RawMessagingTenantRow {
  id: string;
  gym_name: string;
  plan_label: string;
}

/** Internal gym lookup row used strictly inside the server transaction to resolve recipient destination. */
export interface RawMessagingGymTargetRow {
  id: string;
  gym_name: string;
  owner_email: string;
  phone: string;
}

/** Pure framework-free domain model separating DB rows from wire DTOs (Rule 89). */
export interface MessageDomainModel {
  id: string;
  tenantId: string;
  tenantName: string;
  channel: MessageChannel;
  subject: string;
  body: string;
  status: MessageStatus;
  sentAt: Date | null;
  scheduledAt: Date | null;
  createdAt: Date;
}

/** Wire payload matching FE TenantMessageSchema 1:1 (zero recipient email/phone exposed). */
export interface TenantMessageWireItem {
  id: string;
  tenantId: string;
  tenantName: string;
  channel: MessageChannel;
  subject: string;
  body: string;
  status: MessageStatus;
  sentAt: string | null;
  scheduledAt: string | null;
  createdAt: string;
}

/** PII-free tenant picker wire item matching FE MessagingTenantSchema 1:1. */
export interface MessagingTenantWireItem {
  id: string;
  name: string;
  plan: string;
}

/** Request-scoped audit attribution bundle passed to write repositories. */
export interface MessageAuditMeta {
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}
