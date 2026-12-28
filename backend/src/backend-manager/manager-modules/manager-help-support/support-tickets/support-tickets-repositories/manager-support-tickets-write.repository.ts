// RESPONSIBILITY: Transactional TENANT_DB writes for support_tickets, audit_logs, and events_outbox (Rules 8A.1, 30, 41, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (pessimistic write lock + named mutations).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SUPPORT_TICKET_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets.constants';
import {
  SupportTicketEntity,
  type SupportTicketMessageRecord,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';

import type { SupportTicketAuditEventInput } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning all direct support_tickets mutations strictly inside caller UnitOfWork TX. */
@Injectable()
export class ManagerSupportTicketsWriteRepository {
  /** Acquires a pessimistic write lock on an active ticket strictly scoped to (gymId, branchId, id). */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<SupportTicketEntity | null> {
    return manager.getRepository(SupportTicketEntity).findOne({
      where: { id, gymId, branchId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts a new support ticket inside the active transaction and returns its UUID. */
  async insertSupportTicket(
    manager: EntityManager,
    values: QueryDeepPartialEntity<SupportTicketEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(SupportTicketEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates mutable support ticket fields strictly scoped to (gymId, branchId, id). */
  async updateSupportTicketById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    patch: QueryDeepPartialEntity<SupportTicketEntity>,
  ): Promise<number> {
    const res = await manager
      .getRepository(SupportTicketEntity)
      .update({ id, gymId, branchId }, patch);
    return res.affected ?? 0;
  }

  /** Atomically appends a thread message and bumps updated_at on a non-CLOSED ticket. */
  async appendMessageById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    messages: SupportTicketMessageRecord[],
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "support_tickets"
       SET "messages" = $4::jsonb,
           "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND "branch_id" = $2::uuid
         AND "id" = $3::uuid
         AND "deleted_at" IS NULL
         AND "status" <> 'CLOSED'::"support_tkt_status_enum"
       RETURNING "id"`,
      [gymId, branchId, id, JSON.stringify(messages)],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Soft-deletes a support ticket strictly scoped to (gymId, branchId, id) (Rule 29). */
  async softDeleteById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "support_tickets"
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
    input: SupportTicketAuditEventInput,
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
      entityType: SUPPORT_TICKET_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
