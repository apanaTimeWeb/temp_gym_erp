// RESPONSIBILITY: Owns authoritative TypeScript enums for platform_broadcasts and platform_broadcast_deliveries (Rule 95).
// FLOW: Entities, DTOs, Domain, Repositories -> import enums from constants (never inline in entities).

/** Delivery channels matching PostgreSQL plat_bcast_channel_enum. */
export enum PlatformBroadcastChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP',
  IN_APP = 'IN_APP',
}

/** Lifecycle statuses matching PostgreSQL plat_bcast_status_enum. */
export enum PlatformBroadcastStatus {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  SENDING = 'SENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

/** Audience presets matching PostgreSQL plat_bcast_audience_enum. */
export enum PlatformBroadcastAudience {
  ALL_TENANTS = 'ALL_TENANTS',
  PRO_ONLY = 'PRO_ONLY',
  SUSPENDED_ONLY = 'SUSPENDED_ONLY',
}

/** Per-tenant delivery outcome statuses matching PostgreSQL plat_bcast_del_status_enum. */
export enum PlatformBroadcastDeliveryStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}
