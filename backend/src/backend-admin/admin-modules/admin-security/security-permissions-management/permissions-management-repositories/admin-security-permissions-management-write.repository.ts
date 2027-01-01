// RESPONSIBILITY: Transactional TENANT_DB writes for staff permission overrides, audit_logs, and outbox (Rules 8A.1, 30, 70, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (never writes to sibling staff table).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { PERMISSIONS_AUDIT_ENTITY_TYPE } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';

import type {
  RawSingleStaffOverrideRow,
  RawStaffTargetRow,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Input required to record immutable permission audit trail + outbox event atomically. */
export interface PermissionAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string | null;
  readonly staffId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown>;
  readonly newValue: Record<string, unknown>;
  readonly eventPayload: Record<string, unknown>;
}

/** Intention-revealing write repository executing strictly inside caller-owned UnitOfWork transactions. */
@Injectable()
export class AdminSecurityPermissionsManagementWriteRepository {
  /** Reads and share-locks the target staff member strictly inside the caller's gym (read-only). */
  async lockStaffForShare(
    manager: EntityManager,
    gymId: string,
    staffId: string,
  ): Promise<RawStaffTargetRow | null> {
    const raw: unknown = await manager.query(
      `SELECT
         "id",
         "gym_id",
         "primary_branch_id",
         "user_id",
         "full_name",
         "role_code",
         "status"
       FROM "staff"
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
       FOR SHARE`,
      [staffId, gymId],
    );
    return extractReturningRows<RawStaffTargetRow>(raw)[0] ?? null;
  }

  /** Row-locks active overrides for one staff member in deterministic key order (deadlock-safe). */
  async lockStaffOverrides(
    manager: EntityManager,
    gymId: string,
    staffId: string,
  ): Promise<RawSingleStaffOverrideRow[]> {
    const raw: unknown = await manager.query(
      `SELECT "permission_key", "is_allowed"
       FROM "tenant_staff_permission_overrides"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL
       ORDER BY "permission_key" ASC
       FOR UPDATE`,
      [gymId, staffId],
    );
    return extractReturningRows<RawSingleStaffOverrideRow>(raw);
  }

  /** Atomically upserts one per-staff permission override matching partial unique index. */
  async upsertStaffOverride(
    manager: EntityManager,
    input: {
      gymId: string;
      branchId: string | null;
      staffId: string;
      permissionKey: string;
      isAllowed: boolean;
      actorId: string;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO "tenant_staff_permission_overrides" (
         "gym_id",
         "branch_id",
         "staff_id",
         "permission_key",
         "is_allowed",
         "updated_by"
       )
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::varchar, $5::boolean, $6::varchar)
       ON CONFLICT ("gym_id", "staff_id", "permission_key") WHERE "deleted_at" IS NULL
       DO UPDATE SET
         "is_allowed" = EXCLUDED."is_allowed",
         "updated_by" = EXCLUDED."updated_by",
         "updated_at" = now()`,
      [
        input.gymId,
        input.branchId,
        input.staffId,
        input.permissionKey,
        input.isAllowed,
        input.actorId,
      ],
    );
  }

  /** Soft-deletes all active per-staff overrides for a reset-to-defaults action; returns affected count. */
  async softDeleteStaffOverrides(
    manager: EntityManager,
    gymId: string,
    staffId: string,
    actorId: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "tenant_staff_permission_overrides"
       SET "deleted_at" = now(),
           "updated_at" = now(),
           "updated_by" = $3::varchar
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, staffId, actorId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Appends immutable outbox event + audit log record atomically inside the transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: PermissionAuditEventInput,
  ): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.staffId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: PERMISSIONS_AUDIT_ENTITY_TYPE,
      entityId: input.staffId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
