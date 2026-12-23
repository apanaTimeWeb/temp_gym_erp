// RESPONSIBILITY: Wire, raw SQL row, and idempotent result types for integrations-management (Rules 78, 82A).
// FLOW: Repos -> Mappers -> Services -> Controllers -> FE Zod schemas 1:1.

/** Active tenant selector item matching FE SuperadminIntegrationTenantSchema. */
export interface IntegrationTenantWire {
  readonly id: string;
  readonly name: string;
}

/** Integration health row matching FE response schema strictly (zero secrets). */
export interface IntegrationConnectionWire {
  readonly name: string;
  readonly type: string;
  readonly status: string;
  readonly lastEvent: string | null;
  readonly failedEvents: number;
  readonly health: number;
}

/** Webhook delivery projection row matching FE response schema strictly. */
export interface IntegrationWebhookWire {
  readonly id: string;
  readonly event: string;
  readonly integration: string;
  readonly status: string;
  readonly attempts: number;
  readonly latency: number;
  readonly time: string;
}

/** Masked API key row matching FE SuperadminIntegrationKeySchema (never exposes key_hash or secretKey). */
export interface IntegrationApiKeyWire {
  readonly id: string;
  readonly tenant: string;
  readonly label: string;
  readonly status: string;
  readonly lastUsed: string | null;
  readonly rateLimit: string;
}

/** Combined payload returned by GET /api/v1/superadmin/integrations. */
export interface IntegrationsOverviewPayload {
  readonly tenants: IntegrationTenantWire[];
  readonly integrations: IntegrationConnectionWire[];
  readonly webhooks: IntegrationWebhookWire[];
  readonly keys: IntegrationApiKeyWire[];
}

/** Result payload returned by POST /api/v1/superadmin/integrations/keys (ephemeral secretKey once). */
export interface GenerateApiKeyResultWire {
  readonly key: IntegrationApiKeyWire;
  readonly secretKey: string;
}

/** Raw SQL row projected from MASTER_DB.platform_gyms (zero owner PII). */
export interface RawIntegrationTenantRow {
  readonly id: string;
  readonly gym_name: string;
}

/** Raw SQL row projected from MASTER_DB.platform_integrations (never selects api_secret_encrypted). */
export interface RawIntegrationRow {
  readonly id: string;
  readonly provider_key: string;
  readonly display_name: string;
  readonly is_enabled: boolean;
  readonly config_json: Record<string, unknown> | null;
}

/** Raw SQL row projected from MASTER_DB.events_outbox for real webhook events only. */
export interface RawWebhookOutboxRow {
  readonly id: string;
  readonly event_name: string;
  readonly status: string;
  readonly attempts: number;
  readonly occurred_at: Date;
  readonly published_at: Date | null;
}

/** Raw SQL row projected from platform_integration_api_keys LEFT JOIN platform_gyms (never selects key_hash). */
export interface RawIntegrationApiKeyRow {
  readonly id: string;
  readonly gym_name: string | null;
  readonly label: string;
  readonly revoked_at: Date | null;
  readonly last_used_at: Date | null;
  readonly rate_limit_label: string;
}

/** Canonical wrapper returned by IdempotencyService-protected command handlers. */
export interface IdempotentIntegrationsCommandResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
