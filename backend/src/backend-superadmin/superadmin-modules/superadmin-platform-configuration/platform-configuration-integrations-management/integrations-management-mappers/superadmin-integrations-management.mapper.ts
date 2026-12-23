// RESPONSIBILITY: Pure mappers projecting DB rows to FE Zod schemas while omitting secrets/hashes/PII (Rules 52, 53, 78).
// FLOW: ReadRepo / WriteRepo -> SuperadminIntegrationsManagementMapper -> API JSON envelope.

import {
  resolveIntegrationHealth,
  resolveIntegrationStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-domain/superadmin-integrations-management.domain';

import type {
  IntegrationApiKeyWire,
  IntegrationConnectionWire,
  IntegrationTenantWire,
  IntegrationWebhookWire,
  RawIntegrationApiKeyRow,
  RawIntegrationRow,
  RawIntegrationTenantRow,
  RawWebhookOutboxRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-types/superadmin-integrations-management.types';

/** Pure static mapper enforcing strict secret stripping and FE schema parity. */
export class SuperadminIntegrationsManagementMapper {
  /** Projects active gym row to selector option (zero owner PII). */
  static toTenantWire(row: RawIntegrationTenantRow): IntegrationTenantWire {
    return { id: row.id, name: row.gym_name };
  }

  /** Projects platform_integrations row without api_secret_encrypted. */
  static toIntegrationWire(row: RawIntegrationRow): IntegrationConnectionWire {
    const cfg = row.config_json;
    const rawFailed = cfg?.failedEvents;
    const failedEvents =
      typeof rawFailed === 'number' && Number.isFinite(rawFailed)
        ? Math.max(0, Math.trunc(rawFailed))
        : 0;
    const lastEvent = typeof cfg?.lastEvent === 'string' ? cfg.lastEvent : null;
    const typeLabel =
      typeof cfg?.type === 'string' && cfg.type.trim().length > 0
        ? cfg.type.trim().toUpperCase()
        : 'INTEGRATION';
    return {
      name: row.display_name,
      type: typeLabel,
      status: resolveIntegrationStatus(row.is_enabled, cfg),
      lastEvent,
      failedEvents,
      health: resolveIntegrationHealth(row.is_enabled, cfg),
    };
  }

  /** Projects real webhook outbox rows into FE webhook delivery shape with truthful latency ms. */
  static toWebhookWire(row: RawWebhookOutboxRow): IntegrationWebhookWire {
    const occurredMs = new Date(row.occurred_at).getTime();
    const publishedMs = row.published_at ? new Date(row.published_at).getTime() : occurredMs;
    const latency = Math.max(0, publishedMs - occurredMs);
    const status =
      row.status === 'PUBLISHED' ? 'DELIVERED' : row.status === 'FAILED' ? 'FAILED' : 'ACTIVE';
    return {
      id: row.id,
      event: row.event_name,
      integration: row.event_name.split('.')[1] ?? 'SYSTEM',
      status,
      attempts: Math.max(0, row.attempts),
      latency,
      time: new Date(row.occurred_at).toISOString(),
    };
  }

  /** Projects platform_integration_api_keys row without exposing key_hash or plaintext secret. */
  static toApiKeyWire(row: RawIntegrationApiKeyRow): IntegrationApiKeyWire {
    return {
      id: row.id,
      tenant: row.gym_name ?? 'Platform',
      label: row.label,
      status: row.revoked_at ? 'REVOKED' : 'ACTIVE',
      lastUsed: row.last_used_at ? new Date(row.last_used_at).toISOString() : null,
      rateLimit: row.rate_limit_label,
    };
  }
}
