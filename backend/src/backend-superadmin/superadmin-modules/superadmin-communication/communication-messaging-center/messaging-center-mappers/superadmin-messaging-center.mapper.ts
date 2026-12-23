// RESPONSIBILITY: Translates MASTER_DB message & tenant rows into pure domain models and PII-free FE wire payloads (Rules 35, 80, 89).
// FLOW: Repositories -> toDomain() -> Services -> toWire() -> Controllers -> FE TenantMessageSchema.

import {
  resolveMessageChannel,
  resolveMessageStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-domain/superadmin-messaging-center.domain';

import type {
  MessageDomainModel,
  MessagingTenantWireItem,
  RawMessagingTenantRow,
  RawPlatformMessageRow,
  TenantMessageWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';

function toDateOrNull(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  return toDateOrNull(value)?.toISOString() ?? null;
}

/**
 * Projects a raw SQL row into a framework-free MessageDomainModel (omits internal recipient PII).
 * @param row - SQL row from platform_messages joined with platform_gyms.gym_name.
 * @returns Pure domain model independent of TypeORM.
 */
export function mapRawMessageToDomain(row: RawPlatformMessageRow): MessageDomainModel {
  return {
    id: row.id,
    tenantId: row.gym_id,
    tenantName: row.tenant_name,
    channel: resolveMessageChannel(row.channel),
    subject: row.subject,
    body: row.body,
    status: resolveMessageStatus(row.status),
    sentAt: toDateOrNull(row.sent_at),
    scheduledAt: toDateOrNull(row.scheduled_at),
    createdAt: toDateOrNull(row.created_at) ?? new Date(0),
  };
}

/**
 * Maps a MessageDomainModel into the exact FE TenantMessageSchema wire shape.
 * @param model - Pure message domain model.
 * @returns Serialized wire item with ISO-8601 UTC timestamps.
 */
export function mapMessageDomainToWire(model: MessageDomainModel): TenantMessageWireItem {
  return {
    id: model.id,
    tenantId: model.tenantId,
    tenantName: model.tenantName,
    channel: model.channel,
    subject: model.subject,
    body: model.body,
    status: model.status,
    sentAt: toIsoOrNull(model.sentAt),
    scheduledAt: toIsoOrNull(model.scheduledAt),
    createdAt: model.createdAt.toISOString(),
  };
}

/**
 * Convenience mapper projecting a SQL row to TenantMessageWireItem through MessageDomainModel.
 * @param row - Raw SQL row from platform_messages.
 * @returns Wire payload matching FE TenantMessageSchema.
 */
export function mapMessageRowToWire(row: RawPlatformMessageRow): TenantMessageWireItem {
  return mapMessageDomainToWire(mapRawMessageToDomain(row));
}

/**
 * Projects an active platform_gyms row into a minimal PII-free picker item.
 * @param row - SQL row from platform_gyms.
 * @returns Tenant picker wire item matching FE MessagingTenantSchema.
 */
export function mapMessagingTenantToWire(row: RawMessagingTenantRow): MessagingTenantWireItem {
  return { id: row.id, name: row.gym_name, plan: row.plan_label };
}
