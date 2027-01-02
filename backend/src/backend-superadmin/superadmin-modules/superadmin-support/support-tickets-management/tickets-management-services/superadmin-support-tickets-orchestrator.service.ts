// RESPONSIBILITY: Orchestrates idempotent ticket update, reply, close, and assign inside UnitOfWork (Rules 8A.1, 75, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> ReadRepo/WriteRepo.

import { HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_SUPPORT_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.constants';
import {
  PlatformSupportSenderRole,
  PlatformSupportStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.enums';
import {
  collectChangedTicketFields,
  computeResolutionMinutes,
  isTerminalSupportStatus,
  isUuidString,
  resolveNextStatusOnReply,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-domain/superadmin-support-tickets.domain';
import {
  SuperadminSupportAssigneeNotFoundException,
  SuperadminSupportInvalidPayloadException,
  SuperadminSupportTicketNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-exceptions/superadmin-support-tickets.exceptions';
import { SuperadminSupportTicketsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-mappers/superadmin-support-tickets.mapper';
import { SuperadminSupportTicketsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-read.repository';
import { SuperadminSupportTicketsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-write.repository';
import { SuperadminSupportTicketsBridgeService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-bridge.service';

import type {
  SuperadminTicketAssignDto,
  SuperadminTicketReplyDto,
  SuperadminTicketUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-dto/superadmin-support-tickets.dto';
import type {
  IdempotentSupportTicketResult,
  SupportTicketWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-types/superadmin-support-tickets.types';
import type { EntityManager } from 'typeorm';

/** Command orchestrator protecting all 4 ticket mutations with durable PG idempotency. */
@Injectable()
export class SuperadminSupportTicketsOrchestratorService {
  private readonly logger = new Logger(SuperadminSupportTicketsOrchestratorService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminSupportTicketsReadRepository,
    private readonly writeRepo: SuperadminSupportTicketsWriteRepository,
    @Optional() private readonly bridge?: SuperadminSupportTicketsBridgeService,
  ) {}

  private runBridgeSafely(op: string, gymId: string, ticketId: string, task: Promise<unknown>): void {
    void task.catch((err: unknown) => {
      this.logger.warn(
        `Support ticket bridge ${op} failed gymId=${gymId} ticketId=${ticketId} err=${err instanceof Error ? err.name : 'unknown'}`,
      );
    });
  }

  private async hydrateTicket(
    manager: EntityManager,
    ticketId: string,
  ): Promise<SupportTicketWire> {
    const [row, messages] = await Promise.all([
      this.readRepo.findActiveById(ticketId, manager),
      this.readRepo.listMessages(ticketId, manager),
    ]);
    if (!row) throw new SuperadminSupportTicketNotFoundException(ticketId);
    return SuperadminSupportTicketsMapper.toWire(row, messages);
  }

  private ok(
    message: string,
    data: SupportTicketWire,
    requestId: string,
  ): Omit<IdempotentSupportTicketResult<SupportTicketWire>, 'replayed'> {
    return {
      statusCode: HttpStatus.OK,
      body: { success: true as const, message, data, requestId },
    };
  }

  /** Updates ticket metadata/status/priority idempotently under FOR UPDATE. */
  async updateTicket(
    ticketId: string,
    dto: SuperadminTicketUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentSupportTicketResult<SupportTicketWire>> {
    const cleanSubject = dto.subject !== undefined ? sanitizePlainText(dto.subject) : undefined;
    const cleanDesc = dto.description !== undefined ? sanitizePlainText(dto.description) : undefined;
    if (cleanSubject === '' || (cleanSubject === undefined && cleanDesc === undefined && dto.status === undefined && dto.priority === undefined)) {
      throw new SuperadminSupportInvalidPayloadException();
    }
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `PATCH /api/v1/superadmin/tickets/${ticketId}`,
        idempotencyKey,
        payload: { ticketId, subject: cleanSubject, description: cleanDesc, status: dto.status, priority: dto.priority },
      },
      async () => {
        const wire = await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockActiveById(session.manager, ticketId);
          if (!locked) throw new SuperadminSupportTicketNotFoundException(ticketId);
          const changed = collectChangedTicketFields(locked, { subject: cleanSubject, description: cleanDesc, status: dto.status, priority: dto.priority });
          if (changed.length === 0) return this.hydrateTicket(session.manager, ticketId);
          const nextStatus = dto.status ?? locked.status;
          const reopening = dto.status !== undefined && !isTerminalSupportStatus(dto.status) && Boolean(locked.resolved_at);
          const resolvedAt = dto.status !== undefined && isTerminalSupportStatus(dto.status) && !locked.resolved_at ? new Date() : reopening ? null : undefined;
          const resolutionTimeMinutes = resolvedAt === null ? null : resolvedAt ? computeResolutionMinutes(locked.created_at, resolvedAt) : undefined;
          await this.writeRepo.updateTicket(session.manager, ticketId, { subject: cleanSubject, description: cleanDesc, status: dto.status, priority: dto.priority, resolvedAt, resolutionTimeMinutes });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_SUPPORT_EVENTS.UPDATED,
            ticketId,
            gymId: locked.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { ticketId, updatedFields: changed, status: nextStatus },
          });
          if (this.bridge && dto.status !== undefined) {
            const bridge = this.bridge;
            session.onAfterCommit(() => {
              this.runBridgeSafely('syncStatusToTenant', locked.gym_id, ticketId, bridge.syncStatusToTenant({ gymId: locked.gym_id, subject: locked.subject, nextStatus }));
            });
          }
          return this.hydrateTicket(session.manager, ticketId);
        });
        return this.ok('Ticket updated successfully.', wire, requestId);
      },
    );
  }

  /** Appends an immutable reply/internal note and updates status/firstResponseAt atomically. */
  async replyToTicket(
    ticketId: string,
    dto: SuperadminTicketReplyDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentSupportTicketResult<SupportTicketWire>> {
    const content = sanitizePlainText(dto.replyText);
    if (!content) {
      throw new SuperadminSupportInvalidPayloadException('Reply message cannot be empty.');
    }
    const isInternalNote = Boolean(dto.isInternalNote);
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/tickets/${ticketId}/reply`,
        idempotencyKey,
        payload: { ticketId, replyText: content, isInternalNote, statusOnReply: dto.statusOnReply },
      },
      async () => {
        const wire = await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockActiveById(session.manager, ticketId);
          if (!locked) throw new SuperadminSupportTicketNotFoundException(ticketId);
          const now = new Date();
          const messageId = await this.writeRepo.insertMessage(session.manager, {
            ticketId,
            senderId: isUuidString(actor.userId) ? actor.userId : null,
            senderName: 'Superadmin',
            senderRole: PlatformSupportSenderRole.SUPERADMIN,
            content,
            isInternalNote,
          });
          const nextStatus = isInternalNote && !dto.statusOnReply
            ? locked.status
            : resolveNextStatusOnReply(locked.status, dto.statusOnReply);
          const resolving =
            nextStatus === PlatformSupportStatus.RESOLVED ||
            nextStatus === PlatformSupportStatus.CLOSED;
          const resolvedAt = resolving && !locked.resolved_at ? now : undefined;
          await this.writeRepo.updateTicket(session.manager, ticketId, {
            status: nextStatus,
            firstResponseAt: !isInternalNote && !locked.first_response_at ? now : undefined,
            resolvedAt,
            resolutionTimeMinutes: resolvedAt
              ? computeResolutionMinutes(locked.created_at, resolvedAt)
              : undefined,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_SUPPORT_EVENTS.REPLIED,
            ticketId,
            gymId: locked.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { ticketId, messageId, isInternalNote, nextStatus },
          });
          if (this.bridge && !isInternalNote) {
            const bridge = this.bridge;
            session.onAfterCommit(() => {
              this.runBridgeSafely(
                'syncReplyToTenant',
                locked.gym_id,
                ticketId,
                bridge.syncReplyToTenant({
                  gymId: locked.gym_id,
                  subject: locked.subject,
                  replyText: content,
                  nextStatus,
                  isInternalNote,
                }),
              );
            });
          }
          return this.hydrateTicket(session.manager, ticketId);
        });
        return this.ok('Reply sent.', wire, requestId);
      },
    );
  }

  /** Closes one ticket idempotently computing real elapsed resolution minutes. */
  async closeTicket(
    ticketId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentSupportTicketResult<SupportTicketWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/tickets/${ticketId}/close`,
        idempotencyKey,
        payload: { ticketId, op: 'CLOSE' },
      },
      async () => {
        const wire = await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockActiveById(session.manager, ticketId);
          if (!locked) throw new SuperadminSupportTicketNotFoundException(ticketId);
          if (locked.status === PlatformSupportStatus.CLOSED) {
            return this.hydrateTicket(session.manager, ticketId);
          }
          const resolvedAt = locked.resolved_at ? new Date(locked.resolved_at) : new Date();
          await this.writeRepo.updateTicket(session.manager, ticketId, {
            status: PlatformSupportStatus.CLOSED,
            resolvedAt,
            resolutionTimeMinutes: computeResolutionMinutes(locked.created_at, resolvedAt),
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_SUPPORT_EVENTS.CLOSED,
            ticketId,
            gymId: locked.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: {
              ticketId,
              previousStatus: locked.status,
              nextStatus: PlatformSupportStatus.CLOSED,
            },
          });
          if (this.bridge) {
            const bridge = this.bridge;
            session.onAfterCommit(() => {
              this.runBridgeSafely(
                'syncStatusToTenant',
                locked.gym_id,
                ticketId,
                bridge.syncStatusToTenant({
                  gymId: locked.gym_id,
                  subject: locked.subject,
                  nextStatus: PlatformSupportStatus.CLOSED,
                }),
              );
            });
          }
          return this.hydrateTicket(session.manager, ticketId);
        });
        return this.ok('Ticket closed successfully.', wire, requestId);
      },
    );
  }

  /** Assigns ticket to a real active user resolved strictly from MASTER_DB.users. */
  async assignTicket(
    ticketId: string,
    dto: SuperadminTicketAssignDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentSupportTicketResult<SupportTicketWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const normalized = dto.assignee.trim().toLowerCase();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/tickets/${ticketId}/assign`,
        idempotencyKey,
        payload: { ticketId, assignee: normalized },
      },
      async () => {
        const wire = await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockActiveById(session.manager, ticketId);
          if (!locked) throw new SuperadminSupportTicketNotFoundException(ticketId);
          const user = await this.readRepo.findActiveUserByAssignee(dto.assignee, session.manager);
          if (!user) throw new SuperadminSupportAssigneeNotFoundException();
          const nextStatus =
            locked.status === PlatformSupportStatus.OPEN
              ? PlatformSupportStatus.IN_PROGRESS
              : locked.status;
          await this.writeRepo.updateTicket(session.manager, ticketId, {
            assignedUserId: user.id,
            status: nextStatus,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_SUPPORT_EVENTS.ASSIGNED,
            ticketId,
            gymId: locked.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { ticketId, assignedUserId: user.id, nextStatus },
          });
          return this.hydrateTicket(session.manager, ticketId);
        });
        return this.ok('Ticket assigned successfully.', wire, requestId);
      },
    );
  }
}
