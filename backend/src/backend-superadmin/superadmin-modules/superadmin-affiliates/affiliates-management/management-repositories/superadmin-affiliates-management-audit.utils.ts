// RESPONSIBILITY: Local helper persisting transactional outbox events and redacted audit logs for affiliates-management (Rules 30, 35, 50, 52).
// FLOW: Write/Payout repositories inside UnitOfWork -> recordAffiliateEventAndAudit() -> events_outbox + audit_logs.

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Shared explicit projection for platform_affiliates SQL reads and RETURNING clauses. */
export const AFFILIATE_RETURNING_COLUMNS = `
  "id", "code", "name", "email", "phone", "currency",
  "commission_bps", "total_referred", "referral_count",
  "commission_earned_minor"::text AS "commission_earned_minor",
  "pending_payout_minor"::text AS "pending_payout_minor",
  "payout_details_encrypted", "status"::text AS "status",
  "created_at", "updated_at"
`;

/** Non-sensitive event and audit metadata recorded atomically inside the caller's DB transaction. */
export interface AffiliateAuditEventInput {
  readonly eventName: string;
  readonly affiliateId: string;
  readonly actorId: string;
  readonly correlationId: string;
  readonly ipAddress: string | null;
  readonly occurredAt: Date;
  readonly payload: Record<string, unknown>;
}

/** Inserts an outbox event and redacted audit log row using the active transaction manager. */
export async function recordAffiliateEventAndAudit(
  manager: EntityManager,
  input: AffiliateAuditEventInput,
): Promise<void> {
  const eventPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
    eventId: generateUuidV4(),
    eventName: input.eventName,
    eventVersion: 1,
    gymId: null,
    branchId: null,
    aggregateId: input.affiliateId,
    correlationId: input.correlationId,
    occurredAt: input.occurredAt,
    payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
    status: OutboxEventStatus.PENDING,
    attempts: 0,
    publishedAt: null,
    lastError: null,
  };
  await manager.getRepository(EventsOutboxEntity).insert(eventPayload);

  const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
    gymId: null,
    branchId: null,
    actorId: input.actorId,
    actorRole: 'SUPERADMIN',
    action: input.eventName,
    entityType: 'platform_affiliates',
    entityId: input.affiliateId,
    oldValue: null,
    newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
    correlationId: input.correlationId,
    ipAddress: input.ipAddress,
  };
  await manager.getRepository(AuditLogEntity).insert(auditPayload);
}

/** Detects PostgreSQL unique-constraint violation (23505) safely across TypeORM error wrappers. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const direct = (error as { code?: unknown }).code;
  if (direct === '23505') {
    return true;
  }
  const driver = (error as { driverError?: { code?: unknown } }).driverError;
  return driver?.code === '23505';
}
