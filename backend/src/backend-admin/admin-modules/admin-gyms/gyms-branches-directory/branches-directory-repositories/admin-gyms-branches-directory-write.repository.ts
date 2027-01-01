// RESPONSIBILITY: Executes tenant-scoped transactional writes, row locks, audit logs, and outbox events for TENANT_DB.branches (Rules 8A.1, 30, 39A, 92, 99).
// FLOW: OrchestratorService -> UnitOfWork -> WriteRepository -> TENANT_DB (branches, audit_logs, events_outbox).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  ALLOWED_BRANCH_UPDATE_COLUMNS,
  BRANCH_AUDIT_ENTITY_TYPE,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

import type {
  BranchAuditEventInput,
  CreateBranchPersistInput,
  PersistedBranchRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory-write.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const BRANCH_SELECT_COLUMNS = `"id", "gym_id", "code", "name", "gst_number", "phone", "email", "address", "city", "state", "opening_time", "closing_time", "max_capacity", "timezone", "currency", "is_primary", "is_active"`;

/** Intention-revealing write repository for TENANT_DB.branches operating inside caller-owned transactions. */
@Injectable()
export class AdminGymsBranchesDirectoryWriteRepository {
  /** Locks all non-deleted tenant branches FOR UPDATE to serialize quota and last-active checks. */
  async lockTenantBranches(manager: EntityManager, gymId: string): Promise<PersistedBranchRow[]> {
    const raw: unknown = await manager.query(
      `SELECT ${BRANCH_SELECT_COLUMNS}
       FROM "branches"
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId],
    );
    return extractReturningRows<PersistedBranchRow>(raw);
  }

  /** Checks case-insensitive uniqueness of branch code among non-deleted rows in the tenant. */
  async existsDuplicateCode(
    manager: EntityManager,
    gymId: string,
    code: string,
    excludeBranchId?: string,
  ): Promise<boolean> {
    const params: unknown[] = [gymId, code];
    const excludeClause = excludeBranchId ? ` AND "id" <> $3::uuid` : '';
    if (excludeBranchId) params.push(excludeBranchId);
    const raw: unknown = await manager.query(
      `SELECT 1 FROM "branches"
       WHERE "gym_id" = $1::uuid AND UPPER("code") = UPPER($2) AND "deleted_at" IS NULL${excludeClause}
       LIMIT 1`,
      params,
    );
    return extractReturningRows<Record<string, unknown>>(raw).length > 0;
  }

  /** Clears existing is_primary flag before promoting a different branch inside the same transaction. */
  async clearPrimaryFlag(
    manager: EntityManager,
    gymId: string,
    excludeBranchId?: string,
  ): Promise<void> {
    const params: unknown[] = [gymId];
    const excludeClause = excludeBranchId ? ` AND "id" <> $2::uuid` : '';
    if (excludeBranchId) params.push(excludeBranchId);
    await manager.query(
      `UPDATE "branches"
       SET "is_primary" = false, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "is_primary" = true AND "deleted_at" IS NULL${excludeClause}`,
      params,
    );
  }

  /** Inserts a new tenant branch and returns the persisted row. */
  async insertBranch(
    manager: EntityManager,
    input: CreateBranchPersistInput,
  ): Promise<PersistedBranchRow> {
    const raw: unknown = await manager.query(
      `INSERT INTO "branches" (
         "gym_id", "code", "name", "gst_number", "phone", "email",
         "address", "city", "state", "opening_time", "closing_time",
         "max_capacity", "timezone", "currency", "is_primary", "is_active"
       )
       VALUES (
         $1::uuid, $2, $3, $4, $5, $6,
         $7, $8, $9, $10, $11,
         $12::int, $13, $14, $15::boolean, true
       )
       RETURNING ${BRANCH_SELECT_COLUMNS}`,
      [
        input.gymId, input.code, input.name, input.gstNumber, input.phone, input.email,
        input.address, input.city, input.state, input.openingTime, input.closingTime,
        input.maxCapacity, input.timezone, input.currency, input.isPrimary,
      ],
    );
    return extractReturningRows<PersistedBranchRow>(raw)[0]!;
  }

  /** Updates mutable branch columns using the strict static allowlist (Rule 92). */
  async updateBranch(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    patch: Partial<Record<keyof typeof ALLOWED_BRANCH_UPDATE_COLUMNS, unknown>>,
  ): Promise<PersistedBranchRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [gymId, branchId];
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || !Object.prototype.hasOwnProperty.call(ALLOWED_BRANCH_UPDATE_COLUMNS, key)) continue;
      const column = ALLOWED_BRANCH_UPDATE_COLUMNS[key as keyof typeof ALLOWED_BRANCH_UPDATE_COLUMNS];
      params.push(value);
      sets.push(`"${column}" = $${params.length}`);
    }
    if (sets.length === 0) return null;
    sets.push(`"updated_at" = now()`);
    const raw: unknown = await manager.query(
      `UPDATE "branches" SET ${sets.join(', ')}
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING ${BRANCH_SELECT_COLUMNS}`,
      params,
    );
    return extractReturningRows<PersistedBranchRow>(raw)[0] ?? null;
  }

  /** Flips branch active status conditionally scoped to (gym_id, id). */
  async updateBranchStatus(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    isActive: boolean,
  ): Promise<PersistedBranchRow | null> {
    const raw: unknown = await manager.query(
      `UPDATE "branches"
       SET "is_active" = $3::boolean, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING ${BRANCH_SELECT_COLUMNS}`,
      [gymId, branchId, isActive],
    );
    return extractReturningRows<PersistedBranchRow>(raw)[0] ?? null;
  }

  /** Records immutable audit_logs row and durable events_outbox row atomically (Rules 8A.1 & 30). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: BranchAuditEventInput,
  ): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.branchId,
      occurredAt: new Date(),
      correlationId: input.correlationId,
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
      entityType: BRANCH_AUDIT_ENTITY_TYPE,
      entityId: input.branchId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
      correlationId: input.correlationId,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
