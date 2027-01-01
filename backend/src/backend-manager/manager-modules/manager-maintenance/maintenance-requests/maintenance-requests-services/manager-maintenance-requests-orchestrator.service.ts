// RESPONSIBILITY: Atomic orchestrator for maintenance create, update, resolve, and soft-delete mutations (Rules 8, 41, 103, 106, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_MAINTENANCE_REQUESTS_EVENTS } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests-events.constants';
import {
  MAINTENANCE_CACHE_CONFIG,
  MAINTENANCE_LIMITS,
  MAINTENANCE_MESSAGES,
  MAINTENANCE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';
import {
  canResolveMaintenanceStatus,
  isTerminalMaintenanceStatus,
  resolveEstimatedCostMinor,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-domain/manager-maintenance-requests.domain';
import {
  MaintenanceAlreadyResolvedException,
  MaintenanceCostMismatchException,
  MaintenanceEmptyUpdateException,
  MaintenanceInvalidIdException,
  MaintenanceInvalidStatusTransitionException,
  MaintenanceMutationFailedException,
  MaintenanceNotFoundException,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-exceptions/manager-maintenance-requests.exceptions';
import {
  toMaintenanceDomain,
  toMaintenanceWire,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-mappers/manager-maintenance-requests.mapper';
import { MaintenanceStatus } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';
import { ManagerMaintenanceRequestsReadRepository } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/manager-maintenance-requests-read.repository';
import { ManagerMaintenanceRequestsWriteRepository } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/manager-maintenance-requests-write.repository';

import type {
  CreateMaintenanceTicketDto,
  UpdateMaintenanceTicketDto,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-dto/manager-maintenance-requests-write.dto';
import type {
  MaintenanceDeleteResultWire,
  MaintenanceTicketWire,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, row locks, minor-unit fidelity, and state guards. */
@Injectable()
export class ManagerMaintenanceRequestsOrchestratorService {
  private readonly logger = new Logger(ManagerMaintenanceRequestsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerMaintenanceRequestsReadRepository,
    private readonly writeRepo: ManagerMaintenanceRequestsWriteRepository,
  ) {}

  private assertUuid(id: string): void {
    if (!MAINTENANCE_PATTERNS.UUID.test(id)) throw new MaintenanceInvalidIdException();
  }

  private async invalidateStatsCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const verKey = this.redisCache.buildKey(
      MAINTENANCE_CACHE_CONFIG.NAMESPACE,
      scope,
      MAINTENANCE_CACHE_CONFIG.STATS_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), MAINTENANCE_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof MaintenanceInvalidIdException ||
      error instanceof MaintenanceEmptyUpdateException ||
      error instanceof MaintenanceCostMismatchException ||
      error instanceof MaintenanceNotFoundException ||
      error instanceof MaintenanceAlreadyResolvedException ||
      error instanceof MaintenanceInvalidStatusTransitionException
    ) {
      throw error;
    }
    this.logger.error(
      `Maintenance ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new MaintenanceMutationFailedException();
  }

  /** Creates a new branch-scoped maintenance ticket with integer minor-unit cost validation. */
  async createMaintenanceRequest(
    actor: AuthenticatedActor,
    dto: CreateMaintenanceTicketDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<MaintenanceTicketWire>>> {
    const resolvedCost = resolveEstimatedCostMinor(dto.estimatedCostMinor, dto.estimatedCost);
    if (resolvedCost.conflict) throw new MaintenanceCostMismatchException();
    const currency = dto.currency ?? MAINTENANCE_LIMITS.DEFAULT_CURRENCY;

    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/maintenance', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const estimatedCostMinor = resolvedCost.value !== undefined ? String(resolvedCost.value) : null;
            const id = await this.writeRepo.insertMaintenanceRequest(session.manager, {
              gymId, branchId, equipmentName: dto.equipment, issueSummary: dto.title, priority: dto.priority,
              status: MaintenanceStatus.OPEN, assignedVendor: dto.assignedVendor ?? null,
              estimatedCostMinor, currency, resolvedById: null, resolvedAt: null,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MAINTENANCE_REQUESTS_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { status: MaintenanceStatus.OPEN, priority: dto.priority, estimatedCostMinor: resolvedCost.value ?? null, currency },
              eventPayload: { ticketId: id, priority: dto.priority, status: MaintenanceStatus.OPEN, estimatedCostMinor: resolvedCost.value ?? null, currency },
            });
            const created = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!created) throw new MaintenanceMutationFailedException();
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            return toMaintenanceWire(toMaintenanceDomain(created));
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: MAINTENANCE_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Partially updates an active ticket (blocks terminal state edits with 409). */
  async updateMaintenanceRequest(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateMaintenanceTicketDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<MaintenanceTicketWire>>> {
    this.assertUuid(id);
    if (
      dto.title === undefined &&
      dto.equipment === undefined &&
      dto.priority === undefined &&
      dto.status === undefined &&
      dto.assignedVendor === undefined &&
      dto.estimatedCostMinor === undefined &&
      dto.estimatedCost === undefined &&
      dto.currency === undefined
    ) {
      throw new MaintenanceEmptyUpdateException();
    }
    if (dto.status && isTerminalMaintenanceStatus(dto.status)) {
      throw new MaintenanceInvalidStatusTransitionException();
    }
    const resolvedCost = resolveEstimatedCostMinor(dto.estimatedCostMinor, dto.estimatedCost);
    if (resolvedCost.conflict) throw new MaintenanceCostMismatchException();

    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/maintenance/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new MaintenanceNotFoundException();
            if (isTerminalMaintenanceStatus(locked.status)) throw new MaintenanceAlreadyResolvedException();

            const patch = {
              ...(dto.title !== undefined && dto.title !== locked.issueSummary ? { issueSummary: dto.title } : {}),
              ...(dto.equipment !== undefined && dto.equipment !== locked.equipmentName ? { equipmentName: dto.equipment } : {}),
              ...(dto.priority !== undefined && dto.priority !== locked.priority ? { priority: dto.priority } : {}),
              ...(dto.status !== undefined && dto.status !== locked.status ? { status: dto.status } : {}),
              ...(dto.assignedVendor !== undefined && dto.assignedVendor !== locked.assignedVendor ? { assignedVendor: dto.assignedVendor } : {}),
              ...(resolvedCost.value !== undefined && String(resolvedCost.value) !== locked.estimatedCostMinor ? { estimatedCostMinor: String(resolvedCost.value) } : {}),
              ...(dto.currency !== undefined && dto.currency !== locked.currency ? { currency: dto.currency } : {}),
            };
            if (Object.keys(patch).length > 0) {
              const affected = await this.writeRepo.updateMaintenanceById(session.manager, gymId, branchId, id, patch);
              if (affected === 0) throw new MaintenanceNotFoundException();
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_MAINTENANCE_REQUESTS_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { status: locked.status, priority: locked.priority },
                newValue: { status: dto.status ?? locked.status, priority: dto.priority ?? locked.priority },
                eventPayload: { ticketId: id, status: dto.status ?? locked.status, priority: dto.priority ?? locked.priority },
              });
              session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            }
            const updated = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!updated) throw new MaintenanceNotFoundException();
            return toMaintenanceWire(toMaintenanceDomain(updated));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MAINTENANCE_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Atomically transitions an OPEN/IN_PROGRESS ticket to RESOLVED (rejects terminal tickets with 409). */
  async resolveMaintenanceRequest(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<MaintenanceTicketWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `POST /api/v1/manager/maintenance/${id}/resolve`, idempotencyKey, payload: { id } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new MaintenanceNotFoundException();
            if (!canResolveMaintenanceStatus(locked.status)) throw new MaintenanceAlreadyResolvedException();

            const affected = await this.writeRepo.resolveById(session.manager, gymId, branchId, id, actor.userId);
            if (affected === 0) throw new MaintenanceAlreadyResolvedException();

            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MAINTENANCE_REQUESTS_EVENTS.RESOLVED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status },
              newValue: { status: MaintenanceStatus.RESOLVED },
              eventPayload: { ticketId: id, status: MaintenanceStatus.RESOLVED, resolvedById: actor.userId },
            });
            const resolved = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!resolved) throw new MaintenanceNotFoundException();
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            return toMaintenanceWire(toMaintenanceDomain(resolved));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MAINTENANCE_MESSAGES.RESOLVED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'resolve', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a maintenance request strictly scoped to caller branch (Rule 29). */
  async deleteMaintenanceRequest(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<MaintenanceDeleteResultWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/maintenance/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new MaintenanceNotFoundException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id);
            if (affected === 0) throw new MaintenanceNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MAINTENANCE_REQUESTS_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status, priority: locked.priority },
              newValue: { deleted: true },
              eventPayload: { ticketId: id },
            });
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MAINTENANCE_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
