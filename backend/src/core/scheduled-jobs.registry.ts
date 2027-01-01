// RESPONSIBILITY: Master inventory of all distributed scheduled jobs across the backend (Rule 42 & Rule 96).
// FLOW: New scheduled job added in {submodule}-jobs/ -> registered here in same PR -> ops/AI visibility.

/**
 * Mandatory metadata descriptor for every distributed scheduled job (Rule 96).
 */
export interface ScheduledJobRegistryEntry {
  readonly name: string;
  readonly module: string;
  readonly file: string;
  /** Standard 5-field cron expression evaluated in UTC or per-tenant business timezone. */
  readonly schedule: string;
  readonly description: string;
  readonly touchesEntities: readonly string[];
  readonly failureBehavior: string;
  readonly idempotent: boolean;
  readonly lastReviewedBy: string;
}

/**
 * Authoritative master registry of all distributed scheduled jobs.
 * Note: backend-auth and backend-public currently declare zero scheduled jobs;
 * register every future job (e.g. outbox cleanup, expiry notifier, 90-day offboarding purge) here in the same PR.
 */
export const SCHEDULED_JOBS_REGISTRY: readonly ScheduledJobRegistryEntry[] = [
  {
    name: 'OutboxRelayWorker',
    module: 'infrastructure-workflows',
    file: 'src/infrastructure/workflows/outbox-relay.service.ts',
    schedule: '*/1 * * * *',
    description:
      'Polls pending rows in events_outbox and relays committed domain events to Redis Streams.',
    touchesEntities: ['events_outbox'],
    failureBehavior:
      'Rows stay PENDING with incremented attempts until acknowledged by Redis Streams.',
    idempotent: true,
    lastReviewedBy: 'platform-architecture',
  },
] as const;
