// RESPONSIBILITY: Transactional TENANT_DB writes for maintenance_requests, audit_logs, and events_outbox (Rules 8A.1, 30, 41, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (pessimistic write lock + named mutations).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MAINTENANCE_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';
import {
  MaintenanceRequestEntity,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';

import type { MaintenanceAuditEventInput } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning all direct maintenance_requests mutations strictly inside caller UnitOfWork TX. */
@Injectable()
export class ManagerMaintenanceRequestsWriteRepository {
  /** Acquires a pessimistic write lock on an active ticket strictly scoped to (gymId, branchId, id). */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<MaintenanceRequestEntity | null> {
    return manager.getRepository(MaintenanceRequestEntity).findOne({
      where: { id, gymId, branchId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts a new maintenance ticket inside the active transaction and returns its UUID. */
  async insertMaintenanceRequest(
    manager: EntityManager,
    values: QueryDeepPartialEntity<MaintenanceRequestEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(MaintenanceRequestEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates mutable maintenance fields strictly scoped to (gymId, branchId, id). */
  async updateMaintenanceById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    patch: QueryDeepPartialEntity<MaintenanceRequestEntity>,
  ): Promise<number> {
    const res = await manager
      .getRepository(MaintenanceRequestEntity)
      .update({ id, gymId, branchId }, patch);
    return res.affected ?? 0;
  }

  /** Atomically transitions an OPEN/IN_PROGRESS ticket to RESOLVED with actor and timestamp. */
  async resolveById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    resolvedById: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "maintenance_requests"
       SET "status" = $4::"maint_req_status_enum",
           "resolved_by_id" = $5::uuid,
           "resolved_at" = now(),
           "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND "branch_id" = $2::uuid
         AND "id" = $3::uuid
         AND "deleted_at" IS NULL
         AND "status"::text = ANY(ARRAY['OPEN','IN_PROGRESS']::text[])
       RETURNING "id"`,
      [gymId, branchId, id, MaintenanceStatus.RESOLVED, resolvedById],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Soft-deletes a maintenance request strictly scoped to (gymId, branchId, id) (Rule 29). */
  async softDeleteById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "maintenance_requests"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, id],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Atomically appends a durable outbox event + redacted audit_logs entry inside the active TX (Rules 8A.1, 30). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: MaintenanceAuditEventInput,
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.aggregateId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: MAINTENANCE_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
