// RESPONSIBILITY: Transactional MASTER_DB writes for platform_support_tickets, messages, outbox, and audit_logs (Rules 8A.1, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminSupportTicketsWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SUPPORT_TICKET_AUDIT_ENTITY_TYPE } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.constants';
import { PlatformSupportTicketMessageEntity } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/platform-support-ticket-message.entity';

import type {
  PlatformSupportPriority,
  PlatformSupportSenderRole,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedTicketRow {
  readonly id: string;
  readonly gym_id: string;
  readonly subject: string;
  readonly description: string | null;
  readonly priority: PlatformSupportPriority;
  readonly status: PlatformSupportStatus;
  readonly created_at: Date | string;
  readonly resolved_at: Date | string | null;
  readonly first_response_at: Date | string | null;
}

interface AuditAndEventInput {
  readonly eventName: string;
  readonly ticketId: string;
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Intention-revealing write repository locking parent tickets with FOR UPDATE. */
@Injectable()
export class SuperadminSupportTicketsWriteRepository {
  /** Locks one active support ticket inside UnitOfWork. */
  async lockActiveById(manager: EntityManager, ticketId: string): Promise<LockedTicketRow | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "gym_id", "subject", "description", "priority", "status", "created_at", "resolved_at", "first_response_at"
       FROM "platform_support_tickets"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [ticketId],
    );
    return extractReturningRows<LockedTicketRow>(raw)[0] ?? null;
  }

  /** Applies partial field updates cleanly using COALESCE parameterization. */
  async updateTicket(
    manager: EntityManager,
    ticketId: string,
    patch: {
      subject?: string;
      description?: string;
      status?: PlatformSupportStatus;
      priority?: PlatformSupportPriority;
      resolvedAt?: Date | null;
      resolutionTimeMinutes?: number | null;
      firstResponseAt?: Date | null;
      assignedUserId?: string | null;
    },
  ): Promise<void> {
    const sets: string[] = ['"updated_at" = now()'];
    const params: unknown[] = [ticketId];

    if (patch.subject !== undefined) {
      params.push(patch.subject);
      sets.push(`"subject" = $${params.length}::varchar`);
    }
    if (patch.description !== undefined) {
      params.push(patch.description);
      sets.push(`"description" = $${params.length}::text`);
    }
    if (patch.status !== undefined) {
      params.push(patch.status);
      sets.push(`"status" = $${params.length}::plat_tkt_status_enum`);
    }
    if (patch.priority !== undefined) {
      params.push(patch.priority);
      sets.push(`"priority" = $${params.length}::plat_tkt_priority_enum`);
    }
    if (patch.resolvedAt !== undefined) {
      params.push(patch.resolvedAt);
      sets.push(`"resolved_at" = $${params.length}::timestamptz`);
    }
    if (patch.resolutionTimeMinutes !== undefined) {
      params.push(patch.resolutionTimeMinutes);
      sets.push(`"resolution_time_minutes" = $${params.length}::int`);
    }
    if (patch.firstResponseAt !== undefined) {
      params.push(patch.firstResponseAt);
      sets.push(`"first_response_at" = $${params.length}::timestamptz`);
    }
    if (patch.assignedUserId !== undefined) {
      params.push(patch.assignedUserId);
      sets.push(`"assigned_user_id" = $${params.length}::uuid`);
    }

    await manager.query(
      `UPDATE "platform_support_tickets" SET ${sets.join(', ')} WHERE "id" = $1::uuid AND "deleted_at" IS NULL`,
      params,
    );
  }

  /** Inserts one immutable message / internal note row. */
  async insertMessage(
    manager: EntityManager,
    input: {
      ticketId: string;
      senderId: string | null;
      senderName: string;
      senderRole: PlatformSupportSenderRole;
      content: string;
      isInternalNote: boolean;
    },
  ): Promise<string> {
    const repo = manager.getRepository(PlatformSupportTicketMessageEntity);
    const saved = await repo.save(
      repo.create({
        ticketId: input.ticketId,
        senderId: input.senderId,
        senderName: input.senderName,
        senderRole: input.senderRole,
        content: input.content,
        isInternalNote: input.isInternalNote,
        attachmentsJson: [],
      }),
    );
    return saved.id;
  }

  /** Writes transactional outbox event and PII-free immutable audit log atomically. */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.ticketId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: SUPPORT_TICKET_AUDIT_ENTITY_TYPE,
      entityId: input.ticketId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
