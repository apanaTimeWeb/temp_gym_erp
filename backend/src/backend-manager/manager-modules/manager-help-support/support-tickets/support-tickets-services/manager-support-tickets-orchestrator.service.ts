// RESPONSIBILITY: Atomic orchestrator for support ticket create, reply, update, and soft-delete mutations (Rules 8, 41, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_SUPPORT_TICKETS_EVENTS } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets-events.constants';
import {
  SUPPORT_TICKET_CACHE_CONFIG,
  SUPPORT_TICKET_LIMITS,
  SUPPORT_TICKET_MESSAGES,
  SUPPORT_TICKET_PATTERNS,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets.constants';
import {
  buildSupportTicketDiffPatch,
  generateSupportTicketNumber,
  isSupportTicketClosed,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-domain/manager-support-tickets.domain';
import {
  SupportTicketClosedException,
  SupportTicketInvalidIdException,
  SupportTicketInvalidPayloadException,
  SupportTicketMessageLimitException,
  SupportTicketMutationFailedException,
  SupportTicketNotFoundException,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-exceptions/manager-support-tickets.exceptions';
import {
  toSupportTicketDomain,
  toSupportTicketWire,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-mappers/manager-support-tickets.mapper';
import { ManagerSupportTicketsReadRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-read.repository';
import { ManagerSupportTicketsWriteRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-write.repository';
import {
  BranchSupportStatus,
  type SupportTicketMessageRecord,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';
import { ManagerSupportTicketsBridgeService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-bridge.service';

import type {
  CreateSupportTicketDto,
  ReplySupportTicketDto,
  UpdateSupportTicketDto,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-dto/manager-support-tickets-write.dto';
import type {
  SupportTicketDeleteResultWire,
  SupportTicketWire,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, row locks, outbox events, and redacted audit logs. */
@Injectable()
export class ManagerSupportTicketsOrchestratorService {
  private readonly logger = new Logger(ManagerSupportTicketsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerSupportTicketsReadRepository,
    private readonly writeRepo: ManagerSupportTicketsWriteRepository,
    @Optional() private readonly bridge?: ManagerSupportTicketsBridgeService,
  ) {}

  private assertUuid(id: string): void {
    if (!SUPPORT_TICKET_PATTERNS.UUID.test(id)) throw new SupportTicketInvalidIdException();
  }

  private async invalidateStatsCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const verKey = this.redisCache.buildKey(
      SUPPORT_TICKET_CACHE_CONFIG.NAMESPACE,
      scope,
      SUPPORT_TICKET_CACHE_CONFIG.STATS_VERSION_KEY,
    );
    try {
      await this.redisCache.set(verKey, generateUuidV4(), SUPPORT_TICKET_CACHE_CONFIG.TTL_SECONDS * 24);
    } catch (err) {
      this.logger.warn(`Support ticket cache invalidation failed gymId=${gymId} branchId=${branchId} err=${err instanceof Error ? err.name : 'unknown'}`);
    }
  }

  private runBridgeSafely(op: string, gymId: string, ticketNumber: string, task: Promise<unknown>): void {
    void task.catch((err: unknown) => {
      this.logger.warn(`Support ticket bridge ${op} failed gymId=${gymId} ticket=${ticketNumber} err=${err instanceof Error ? err.name : 'unknown'}`);
    });
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof SupportTicketInvalidIdException ||
      error instanceof SupportTicketInvalidPayloadException ||
      error instanceof SupportTicketNotFoundException ||
      error instanceof SupportTicketClosedException ||
      error instanceof SupportTicketMessageLimitException
    ) {
      throw error;
    }
    this.logger.error(
      `Support ticket ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new SupportTicketMutationFailedException();
  }

  /** Raises a new support ticket atomically with initial MANAGER message, outbox event, and audit log. */
  async createTicket(
    actor: AuthenticatedActor,
    dto: CreateSupportTicketDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<SupportTicketWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/support-tickets', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const ticketNumber = generateSupportTicketNumber();
            const initialMsg: SupportTicketMessageRecord = {
              id: generateUuidV4(),
              senderRole: 'MANAGER',
              senderName: SUPPORT_TICKET_LIMITS.DEFAULT_SENDER_NAME,
              message: dto.description,
              sentAt: new Date().toISOString(),
            };
            const id = await this.writeRepo.insertSupportTicket(session.manager, {
              gymId, branchId, ticketNumber, category: dto.category, subject: dto.subject,
              body: dto.description, priority: dto.priority, status: BranchSupportStatus.OPEN,
              messages: [initialMsg], createdById: actor.userId, resolvedAt: null,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_SUPPORT_TICKETS_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { ticketNumber, category: dto.category, priority: dto.priority, status: BranchSupportStatus.OPEN },
              eventPayload: { ticketId: id, ticketNumber, category: dto.category, priority: dto.priority, status: BranchSupportStatus.OPEN },
            });
            const created = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!created) throw new SupportTicketMutationFailedException();
            session.onAfterCommit(() => {
              void this.invalidateStatsCache(gymId, branchId);
              if (this.bridge) {
                this.runBridgeSafely(
                  'mirrorCreatedTicket',
                  gymId,
                  ticketNumber,
                  this.bridge.mirrorCreatedTicket({
                    gymId,
                    ticketNumber,
                    subject: dto.subject,
                    description: dto.description,
                    priority: dto.priority,
                  }),
                );
              }
            });
            return toSupportTicketWire(toSupportTicketDomain(created));
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: SUPPORT_TICKET_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Appends a server-attributed MANAGER reply to an active ticket (blocks CLOSED tickets with 409). */
  async replyToTicket(
    actor: AuthenticatedActor,
    id: string,
    dto: ReplySupportTicketDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<SupportTicketWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `POST /api/v1/manager/support-tickets/${id}/reply`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new SupportTicketNotFoundException();
            if (isSupportTicketClosed(locked.status)) throw new SupportTicketClosedException();

            const existing = Array.isArray(locked.messages) ? locked.messages : [];
            if (existing.length >= SUPPORT_TICKET_LIMITS.MAX_MESSAGES_PER_TICKET) {
              throw new SupportTicketMessageLimitException();
            }
            const nextMsg: SupportTicketMessageRecord = {
              id: generateUuidV4(),
              senderRole: 'MANAGER',
              senderName: SUPPORT_TICKET_LIMITS.DEFAULT_SENDER_NAME,
              message: dto.message,
              sentAt: new Date().toISOString(),
            };
            const affected = await this.writeRepo.appendMessageById(
              session.manager, gymId, branchId, id, [...existing, nextMsg],
            );
            if (affected === 0) throw new SupportTicketClosedException();

            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_SUPPORT_TICKETS_EVENTS.REPLIED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { messageCount: existing.length },
              newValue: { messageCount: existing.length + 1 },
              eventPayload: { ticketId: id, ticketNumber: locked.ticketNumber, messageId: nextMsg.id, senderRole: 'MANAGER' },
            });
            const updated = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!updated) throw new SupportTicketNotFoundException();
            session.onAfterCommit(() => {
              void this.invalidateStatsCache(gymId, branchId);
              if (this.bridge) {
                this.runBridgeSafely(
                  'mirrorManagerReply',
                  gymId,
                  locked.ticketNumber,
                  this.bridge.mirrorManagerReply({
                    gymId,
                    ticketNumber: locked.ticketNumber,
                    senderId: actor.userId,
                    senderName: SUPPORT_TICKET_LIMITS.DEFAULT_SENDER_NAME,
                    message: dto.message,
                  }),
                );
              }
            });
            return toSupportTicketWire(toSupportTicketDomain(updated));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: SUPPORT_TICKET_MESSAGES.REPLIED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'reply', gymId, requestId);
        }
      },
    );
  }

  /** Partially updates an active support ticket (blocks CLOSED tickets with 409). */
  async updateTicket(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateSupportTicketDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<SupportTicketWire>>> {
    this.assertUuid(id);
    if (dto.subject === undefined && dto.category === undefined && dto.priority === undefined && dto.status === undefined) {
      throw new SupportTicketInvalidPayloadException();
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/support-tickets/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new SupportTicketNotFoundException();
            if (isSupportTicketClosed(locked.status)) throw new SupportTicketClosedException();

            const patch = buildSupportTicketDiffPatch(locked, dto);
            if (Object.keys(patch).length > 0) {
              const affected = await this.writeRepo.updateSupportTicketById(session.manager, gymId, branchId, id, patch);
              if (affected === 0) throw new SupportTicketNotFoundException();
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_SUPPORT_TICKETS_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { status: locked.status, priority: locked.priority },
                newValue: { status: dto.status ?? locked.status, priority: dto.priority ?? locked.priority },
                eventPayload: { ticketId: id, ticketNumber: locked.ticketNumber, status: dto.status ?? locked.status },
              });
              session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            }
            const updated = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!updated) throw new SupportTicketNotFoundException();
            return toSupportTicketWire(toSupportTicketDomain(updated));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: SUPPORT_TICKET_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a support ticket strictly scoped to caller branch (Rule 29). */
  async deleteTicket(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<SupportTicketDeleteResultWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/support-tickets/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new SupportTicketNotFoundException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id);
            if (affected === 0) throw new SupportTicketNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_SUPPORT_TICKETS_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status, ticketNumber: locked.ticketNumber },
              newValue: { deleted: true },
              eventPayload: { ticketId: id, ticketNumber: locked.ticketNumber },
            });
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: SUPPORT_TICKET_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
