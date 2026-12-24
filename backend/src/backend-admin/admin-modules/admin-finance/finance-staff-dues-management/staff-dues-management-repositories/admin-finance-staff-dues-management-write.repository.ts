// RESPONSIBILITY: Transactional TENANT_DB FIFO row locking and updates for staff_dues, events_outbox, and audit_logs (zero sibling writes — Rules 0A.2, 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { STAFF_DUES_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-constants/admin-finance-staff-dues-management.constants';
import {
  StaffDueEntity,
  type StaffDuePaymentMode,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/staff-due.entity';

import type {
  DueAllocationItem,
  DueAuditEventInput,
  LockedOpenDueRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-types/admin-finance-staff-dues-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminFinanceStaffDuesManagementWriteRepository {
  /** Locks open/partial staff dues FOR UPDATE in deterministic FIFO order (`created_at ASC, id ASC`). */
  async lockOpenDuesForStaff(
    manager: EntityManager,
    gymId: string,
    staffId: string,
    currency: string,
  ): Promise<LockedOpenDueRow[]> {
    const raw: unknown = await manager.query(
      `SELECT "id", "branch_id" AS "branchId", "due_minor" AS "dueMinor", "settled_minor" AS "settledMinor"
       FROM "staff_dues"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "currency" = $3
         AND "status" <> 'SETTLED' AND "deleted_at" IS NULL
       ORDER BY "created_at" ASC, "id" ASC
       FOR UPDATE`,
      [gymId, staffId, currency],
    );
    return extractReturningRows<LockedOpenDueRow>(raw).map((r) => ({
      id: r.id,
      branchId: r.branchId,
      dueMinor: Number(r.dueMinor ?? 0),
      settledMinor: Number(r.settledMinor ?? 0),
    }));
  }

  /** Applies computed FIFO allocation updates strictly scoped by `(id, gymId)`. */
  async applyDueAllocations(
    manager: EntityManager,
    gymId: string,
    allocations: readonly DueAllocationItem[],
    meta: {
      paidAt: Date;
      paymentMode: StaffDuePaymentMode | null;
      notes: string | null;
      referenceCode: string | null;
      actorId: string;
    },
  ): Promise<void> {
    const repo = manager.getRepository(StaffDueEntity);
    for (const item of allocations) {
      await repo.update(
        { id: item.dueId, gymId },
        {
          settledMinor: item.newSettledMinor,
          status: item.newStatus,
          lastPaidAt: meta.paidAt,
          recordedByUserId: meta.actorId,
          ...(meta.paymentMode !== null ? { paymentMode: meta.paymentMode } : {}),
          ...(meta.notes !== null ? { notes: meta.notes } : {}),
          ...(meta.referenceCode !== null ? { referenceCode: meta.referenceCode } : {}),
        },
      );
    }
  }

  /** Appends immutable outbox event + redacted audit log atomically inside caller transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: DueAuditEventInput,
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
      entityType: STAFF_DUES_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
