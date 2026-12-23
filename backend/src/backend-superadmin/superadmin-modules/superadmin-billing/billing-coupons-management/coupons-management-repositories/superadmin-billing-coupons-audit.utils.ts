// RESPONSIBILITY: Local helper persisting transactional outbox events, redacted audit logs, and shared SQL projections (Rules 30, 50, 52).
// FLOW: WriteRepository inside UnitOfWork -> recordCouponEventAndAudit() -> events_outbox + audit_logs.

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  SuperadminCouponDuplicateCodeException,
  SuperadminCouponNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-exceptions/superadmin-billing-coupons-management.exceptions';

import type { RawPlatformCouponRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Explicit SQL column list shared across coupon reads and RETURNING clauses. */
export const COUPON_RETURNING_COLUMNS = `
  "id", "code", "discount_type"::text AS "discount_type",
  "discount_value_minor", "discount_percent", "currency",
  "valid_from", "valid_until", "max_uses", "used_count",
  "status"::text AS "status", "deleted_at", "created_at", "updated_at"
`;

/** Non-sensitive event and audit metadata recorded atomically inside caller's DB transaction. */
export interface CouponAuditEventInput {
  readonly eventName: string;
  readonly couponId: string;
  readonly actorId: string;
  readonly correlationId: string;
  readonly ipAddress: string | null;
  readonly occurredAt: Date;
  readonly payload: Record<string, unknown>;
}

/** Inserts an outbox event and redacted audit log row using the active transaction manager. */
export async function recordCouponEventAndAudit(
  manager: EntityManager,
  input: CouponAuditEventInput,
): Promise<void> {
  const eventPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
    eventId: generateUuidV4(),
    eventName: input.eventName,
    eventVersion: 1,
    gymId: null,
    branchId: null,
    aggregateId: input.couponId,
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
    entityType: 'platform_saas_coupons',
    entityId: input.couponId,
    oldValue: null,
    newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
    correlationId: input.correlationId,
    ipAddress: input.ipAddress,
  };
  await manager.getRepository(AuditLogEntity).insert(auditPayload);
}

/** Detects PostgreSQL unique-constraint violation (23505) across TypeORM error wrappers. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  if ((error as { code?: unknown }).code === '23505') return true;
  return (error as { driverError?: { code?: unknown } }).driverError?.code === '23505';
}

/** Runs an INSERT/UPDATE ... RETURNING query, translating 23505 to 409 and empty rows to 404. */
export async function execCouponUnique(
  manager: EntityManager,
  sql: string,
  params: unknown[],
): Promise<RawPlatformCouponRow> {
  let raw: unknown;
  try {
    raw = await manager.query(sql, params);
  } catch (error) {
    if (isPgUniqueViolation(error)) throw new SuperadminCouponDuplicateCodeException();
    throw error;
  }
  const row = extractReturningRows<RawPlatformCouponRow>(raw)[0];
  if (!row) throw new SuperadminCouponNotFoundException();
  return row;
}
