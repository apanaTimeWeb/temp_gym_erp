// RESPONSIBILITY: Atomic orchestrator for grievance create, update, resolve, and soft-delete mutations (Rules 8, 41, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_GRIEVANCE_RESOLUTION_EVENTS } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution-events.constants';
import {
  GRIEVANCE_CACHE_CONFIG,
  GRIEVANCE_MESSAGES,
  GRIEVANCE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';
import {
  canResolveGrievanceStatus,
  deriveGrievanceSubject,
  isTerminalGrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-domain/manager-grievance-resolution.domain';
import {
  GrievanceAlreadyClosedException,
  GrievanceEmptyUpdateException,
  GrievanceInvalidIdException,
  GrievanceInvalidStatusTransitionException,
  GrievanceMemberNotFoundException,
  GrievanceMutationFailedException,
  GrievanceNotFoundException,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-exceptions/manager-grievance-resolution.exceptions';
import {
  toGrievanceDomain,
  toGrievanceWire,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-mappers/manager-grievance-resolution.mapper';
import { GrievanceStatus } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';
import { ManagerGrievanceResolutionReadRepository } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/manager-grievance-resolution-read.repository';
import { ManagerGrievanceResolutionWriteRepository } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/manager-grievance-resolution-write.repository';

import type {
  CreateGrievanceTicketDto,
  ResolveGrievanceTicketDto,
  UpdateGrievanceTicketDto,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-dto/manager-grievance-resolution-write.dto';
import type {
  GrievanceDeleteResultWire,
  GrievanceTicketWire,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, row locks, state guards, outbox, and audit logs. */
@Injectable()
export class ManagerGrievanceResolutionOrchestratorService {
  private readonly logger = new Logger(ManagerGrievanceResolutionOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerGrievanceResolutionReadRepository,
    private readonly writeRepo: ManagerGrievanceResolutionWriteRepository,
  ) {}

  private assertUuid(id: string): void {
    if (!GRIEVANCE_PATTERNS.UUID.test(id)) throw new GrievanceInvalidIdException();
  }

  private async invalidateStatsCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const verKey = this.redisCache.buildKey(
      GRIEVANCE_CACHE_CONFIG.NAMESPACE,
      scope,
      GRIEVANCE_CACHE_CONFIG.STATS_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), GRIEVANCE_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof GrievanceInvalidIdException ||
      error instanceof GrievanceEmptyUpdateException ||
      error instanceof GrievanceNotFoundException ||
      error instanceof GrievanceMemberNotFoundException ||
      error instanceof GrievanceAlreadyClosedException ||
      error instanceof GrievanceInvalidStatusTransitionException
    ) {
      throw error;
    }
    this.logger.error(
      `Grievance ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new GrievanceMutationFailedException();
  }

  /** Creates a new branch-scoped grievance ticket atomically with outbox event and redacted audit log. */
  async createGrievance(
    actor: AuthenticatedActor,
    dto: CreateGrievanceTicketDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<GrievanceTicketWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/grievance', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            if (dto.memberId) {
              const exists = await this.readRepo.doesMemberExistInBranch(session.manager, gymId, branchId, dto.memberId);
              if (!exists) throw new GrievanceMemberNotFoundException();
            }
            const subject = deriveGrievanceSubject(dto.issue, dto.subject);
            const id = await this.writeRepo.insertGrievance(session.manager, {
              gymId, branchId, memberId: dto.memberId ?? null, memberName: dto.memberName,
              category: dto.category, subject, description: dto.issue, status: GrievanceStatus.OPEN,
              resolutionNote: null, resolvedById: null, resolvedAt: null,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_GRIEVANCE_RESOLUTION_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { status: GrievanceStatus.OPEN, category: dto.category, hasMemberId: Boolean(dto.memberId) },
              eventPayload: { ticketId: id, category: dto.category, status: GrievanceStatus.OPEN },
            });
            const created = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!created) throw new GrievanceMutationFailedException();
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            return toGrievanceWire(toGrievanceDomain(created));
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: GRIEVANCE_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Partially updates an active grievance ticket (rejects terminal CLOSED/RESOLVED edits with 409). */
  async updateGrievance(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateGrievanceTicketDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<GrievanceTicketWire>>> {
    this.assertUuid(id);
    if (
      dto.memberName === undefined &&
      dto.category === undefined &&
      dto.subject === undefined &&
      dto.issue === undefined &&
      dto.status === undefined
    ) {
      throw new GrievanceEmptyUpdateException();
    }
    if (dto.status && isTerminalGrievanceStatus(dto.status)) {
      throw new GrievanceInvalidStatusTransitionException();
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/grievance/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new GrievanceNotFoundException();
            if (isTerminalGrievanceStatus(locked.status)) throw new GrievanceAlreadyClosedException();

            const patch = {
              ...(dto.memberName !== undefined && dto.memberName !== locked.memberName ? { memberName: dto.memberName } : {}),
              ...(dto.category !== undefined && dto.category !== locked.category ? { category: dto.category } : {}),
              ...(dto.subject !== undefined && dto.subject !== locked.subject ? { subject: dto.subject } : {}),
              ...(dto.issue !== undefined && dto.issue !== locked.description ? { description: dto.issue } : {}),
              ...(dto.status !== undefined && dto.status !== locked.status ? { status: dto.status } : {}),
            };
            if (Object.keys(patch).length > 0) {
              const affected = await this.writeRepo.updateGrievanceById(session.manager, gymId, branchId, id, patch);
              if (affected === 0) throw new GrievanceNotFoundException();
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_GRIEVANCE_RESOLUTION_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { status: locked.status, category: locked.category },
                newValue: { status: dto.status ?? locked.status, category: dto.category ?? locked.category },
                eventPayload: { ticketId: id, status: dto.status ?? locked.status, category: dto.category ?? locked.category },
              });
              session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            }
            const updated = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!updated) throw new GrievanceNotFoundException();
            return toGrievanceWire(toGrievanceDomain(updated));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: GRIEVANCE_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Atomically resolves and closes an OPEN/RESOLVING/INVESTIGATING ticket with a required resolution note. */
  async resolveGrievance(
    actor: AuthenticatedActor,
    id: string,
    dto: ResolveGrievanceTicketDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<GrievanceTicketWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `POST /api/v1/manager/grievance/${id}/resolve`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new GrievanceNotFoundException();
            if (!canResolveGrievanceStatus(locked.status)) throw new GrievanceAlreadyClosedException();

            const affected = await this.writeRepo.resolveById(
              session.manager, gymId, branchId, id, dto.resolutionNote, actor.userId,
            );
            if (affected === 0) throw new GrievanceAlreadyClosedException();

            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_GRIEVANCE_RESOLUTION_EVENTS.RESOLVED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status },
              newValue: { status: GrievanceStatus.CLOSED, hasResolutionNote: true },
              eventPayload: { ticketId: id, status: GrievanceStatus.CLOSED, resolvedById: actor.userId },
            });
            const resolved = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!resolved) throw new GrievanceNotFoundException();
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            return toGrievanceWire(toGrievanceDomain(resolved));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: GRIEVANCE_MESSAGES.RESOLVED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'resolve', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a grievance ticket strictly scoped to caller branch (Rule 29). */
  async deleteGrievance(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<GrievanceDeleteResultWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/grievance/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new GrievanceNotFoundException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id);
            if (affected === 0) throw new GrievanceNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_GRIEVANCE_RESOLUTION_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status, category: locked.category },
              newValue: { deleted: true },
              eventPayload: { ticketId: id },
            });
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: GRIEVANCE_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
