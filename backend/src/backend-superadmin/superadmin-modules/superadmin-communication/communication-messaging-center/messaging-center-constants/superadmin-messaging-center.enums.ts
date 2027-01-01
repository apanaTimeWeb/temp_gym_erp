// RESPONSIBILITY: Owns authoritative TypeScript enums for platform_messages matching DB enums and FE Zod schemas (Rule 95).
// FLOW: Entities, DTOs, Domain, Repositories -> import enums from constants (never inline in entities).

/** Delivery channels matching PostgreSQL plat_msg_channel_enum. */
export enum PlatformMessageChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP',
  IN_APP = 'IN_APP',
}

/** Delivery statuses matching PostgreSQL plat_msg_status_enum. */
export enum PlatformMessageStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  FAILED = 'FAILED',
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
}
