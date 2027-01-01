// RESPONSIBILITY: Atomic orchestrator for automation create, update, and soft-delete mutations (Rules 8, 41, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_COMM_AUTOMATIONS_EVENTS } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations-events.constants';
import {
  AUTOMATION_CACHE_CONFIG,
  AUTOMATION_MESSAGES,
  AUTOMATION_PATTERNS,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations.constants';
import { isPgUniqueViolation } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-domain/manager-communications-automations.domain';
import {
  CommAutomationDuplicateTriggerException,
  CommAutomationEmptyUpdateException,
  CommAutomationInvalidIdException,
  CommAutomationMutationFailedException,
  CommAutomationNotFoundException,
  CommAutomationTemplateNotFoundException,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-exceptions/manager-communications-automations.exceptions';
import {
  toCommAutomationDomain,
  toCommAutomationWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-mappers/manager-communications-automations.mapper';
import { ManagerCommAutomationsReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/manager-communications-automations-read.repository';
import { ManagerCommAutomationsWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/manager-communications-automations-write.repository';

import type {
  CreateCommAutomationDto,
  UpdateCommAutomationDto,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-dto/manager-communications-automations-write.dto';
import type {
  CommAutomationDeleteResultWire,
  CommAutomationWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-types/manager-communications-automations.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, row locks, unique triggers, and outbox events. */
@Injectable()
export class ManagerCommAutomationsOrchestratorService {
  private readonly logger = new Logger(ManagerCommAutomationsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerCommAutomationsReadRepository,
    private readonly writeRepo: ManagerCommAutomationsWriteRepository,
  ) {}

  private assertUuid(id: string): void {
    if (!AUTOMATION_PATTERNS.UUID.test(id)) throw new CommAutomationInvalidIdException();
  }

  private async invalidateListCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const verKey = this.redisCache.buildKey(
      AUTOMATION_CACHE_CONFIG.NAMESPACE,
      scope,
      AUTOMATION_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), AUTOMATION_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof CommAutomationInvalidIdException ||
      error instanceof CommAutomationEmptyUpdateException ||
      error instanceof CommAutomationNotFoundException ||
      error instanceof CommAutomationTemplateNotFoundException ||
      error instanceof CommAutomationDuplicateTriggerException
    ) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new CommAutomationDuplicateTriggerException();
    this.logger.error(
      `Automation ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new CommAutomationMutationFailedException();
  }

  /** Creates a new branch-scoped automation rule (guards duplicate trigger per branch with 409). */
  async createAutomation(
    actor: AuthenticatedActor,
    dto: CreateCommAutomationDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<CommAutomationWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/communications/automations', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            if (dto.templateId) {
              const exists = await this.readRepo.doesTemplateExistInScope(session.manager, gymId, branchId, dto.templateId);
              if (!exists) throw new CommAutomationTemplateNotFoundException();
            }
            const id = await this.writeRepo.insertAutomation(session.manager, {
              gymId, branchId, triggerEvent: dto.type, templateId: dto.templateId ?? null,
              title: dto.title, description: dto.description, channel: dto.channel,
              messageTemplate: dto.messageTemplate, sendTime: dto.sendTime, isEnabled: dto.enabled,
              updatedById: actor.userId,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_COMM_AUTOMATIONS_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { type: dto.type, channel: dto.channel, enabled: dto.enabled, sendTime: dto.sendTime },
              eventPayload: { automationId: id, type: dto.type, channel: dto.channel, enabled: dto.enabled, sendTime: dto.sendTime },
            });
            const created = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!created) throw new CommAutomationMutationFailedException();
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
            return toCommAutomationWire(toCommAutomationDomain(created));
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: AUTOMATION_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Partially updates an automation rule (supports toggle enabled, channel, template, sendTime). */
  async updateAutomation(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateCommAutomationDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<CommAutomationWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/communications/automations/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const hasField =
            dto.type !== undefined ||
            dto.title !== undefined ||
            dto.description !== undefined ||
            dto.enabled !== undefined ||
            dto.channel !== undefined ||
            dto.messageTemplate !== undefined ||
            dto.sendTime !== undefined ||
            dto.templateId !== undefined;
          if (!hasField) throw new CommAutomationEmptyUpdateException();
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new CommAutomationNotFoundException();
            if (dto.templateId) {
              const exists = await this.readRepo.doesTemplateExistInScope(session.manager, gymId, branchId, dto.templateId);
              if (!exists) throw new CommAutomationTemplateNotFoundException();
            }

            const hasActualChange =
              (dto.type !== undefined && dto.type !== locked.triggerEvent) ||
              (dto.title !== undefined && dto.title !== locked.title) ||
              (dto.description !== undefined && dto.description !== locked.description) ||
              (dto.enabled !== undefined && dto.enabled !== locked.isEnabled) ||
              (dto.channel !== undefined && dto.channel !== locked.channel) ||
              (dto.messageTemplate !== undefined && dto.messageTemplate !== locked.messageTemplate) ||
              (dto.sendTime !== undefined && dto.sendTime !== locked.sendTime) ||
              (dto.templateId !== undefined && dto.templateId !== locked.templateId);
            if (!hasActualChange) {
              return toCommAutomationWire(toCommAutomationDomain(locked));
            }

            const patch = {
              ...(dto.type !== undefined ? { triggerEvent: dto.type } : {}),
              ...(dto.title !== undefined ? { title: dto.title } : {}),
              ...(dto.description !== undefined ? { description: dto.description } : {}),
              ...(dto.enabled !== undefined ? { isEnabled: dto.enabled } : {}),
              ...(dto.channel !== undefined ? { channel: dto.channel } : {}),
              ...(dto.messageTemplate !== undefined ? { messageTemplate: dto.messageTemplate } : {}),
              ...(dto.sendTime !== undefined ? { sendTime: dto.sendTime } : {}),
              ...(dto.templateId !== undefined ? { templateId: dto.templateId } : {}),
              updatedById: actor.userId,
            };
            const affected = await this.writeRepo.updateAutomationById(session.manager, gymId, branchId, id, patch);
            if (affected === 0) throw new CommAutomationNotFoundException();

            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_COMM_AUTOMATIONS_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { enabled: locked.isEnabled, channel: locked.channel, sendTime: locked.sendTime },
              newValue: { enabled: dto.enabled ?? locked.isEnabled, channel: dto.channel ?? locked.channel, sendTime: dto.sendTime ?? locked.sendTime },
              eventPayload: { automationId: id, enabled: dto.enabled ?? locked.isEnabled, channel: dto.channel ?? locked.channel, sendTime: dto.sendTime ?? locked.sendTime },
            });
            const updated = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!updated) throw new CommAutomationNotFoundException();
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
            return toCommAutomationWire(toCommAutomationDomain(updated));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: AUTOMATION_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes an automation rule strictly scoped to caller branch (Rule 29). */
  async deleteAutomation(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<CommAutomationDeleteResultWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/communications/automations/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new CommAutomationNotFoundException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id);
            if (affected === 0) throw new CommAutomationNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_COMM_AUTOMATIONS_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { type: locked.triggerEvent, enabled: locked.isEnabled },
              newValue: { deleted: true },
              eventPayload: { automationId: id, type: locked.triggerEvent },
            });
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: AUTOMATION_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
