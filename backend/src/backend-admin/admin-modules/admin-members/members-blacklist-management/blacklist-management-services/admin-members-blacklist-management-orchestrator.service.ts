// RESPONSIBILITY: Atomic orchestrator for blacklist add, remove, toggle, and propagate mutations with Rule 103 idempotency, outbox events, and afterCommit cache invalidation.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(FOR UPDATE + audit + outbox) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  BLACKLIST_CACHE_CONFIG,
  BLACKLIST_EVENTS,
  BLACKLIST_LIMITS,
  BLACKLIST_MESSAGES,
  BLACKLIST_PATTERNS,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import {
  appendBlacklistHistory,
  isPgUniqueViolation,
  normalizeScopeBranches,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-domain/admin-members-blacklist-management.domain';
import {
  BlacklistAlreadyExistsException,
  BlacklistBranchNotFoundException,
  BlacklistInvalidIdException,
  BlacklistInvalidMemberIdException,
  BlacklistInvalidReasonException,
  BlacklistInvalidScopeBranchesException,
  BlacklistMemberNotFoundException,
  BlacklistMutationFailedException,
  BlacklistNotFoundException,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-exceptions/admin-members-blacklist-management.exceptions';
import { mapBlacklistRowToWire } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-mappers/admin-members-blacklist-management.mapper';
import { AdminMembersBlacklistManagementReadRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/admin-members-blacklist-management-read.repository';
import { AdminMembersBlacklistManagementWriteRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/admin-members-blacklist-management-write.repository';
import { BlacklistScope } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';

import type { CreateBlacklistEntryDto } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-dto/admin-members-blacklist-management-write.dto';
import type { BlacklistedMemberWire } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow coordinator strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminMembersBlacklistManagementOrchestratorService {
  private readonly logger = new Logger(AdminMembersBlacklistManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminMembersBlacklistManagementReadRepository,
    private readonly writeRepo: AdminMembersBlacklistManagementWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async invalidateCache(gymId: string): Promise<void> {
    const kpiKey = this.redisCache.buildKey(BLACKLIST_CACHE_CONFIG.NAMESPACE, gymId, BLACKLIST_CACHE_CONFIG.KPI_PREFIX);
    const verKey = this.redisCache.buildKey(BLACKLIST_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.delMany([kpiKey]);
    await this.redisCache.set(verKey, generateUuidV4(), BLACKLIST_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private assertUuid(id: string, isMember = false): void {
    if (!BLACKLIST_PATTERNS.UUID.test(id)) {
      throw isMember ? new BlacklistInvalidMemberIdException() : new BlacklistInvalidIdException();
    }
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof BlacklistInvalidIdException ||
      error instanceof BlacklistInvalidMemberIdException ||
      error instanceof BlacklistInvalidReasonException ||
      error instanceof BlacklistInvalidScopeBranchesException ||
      error instanceof BlacklistNotFoundException ||
      error instanceof BlacklistMemberNotFoundException ||
      error instanceof BlacklistBranchNotFoundException ||
      error instanceof BlacklistAlreadyExistsException
    ) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new BlacklistAlreadyExistsException();
    this.logger.error(
      `Blacklist ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new BlacklistMutationFailedException();
  }

  /** Creates a new active blacklist record (rejects cross-tenant refs and duplicate active bans with 409). */
  async addToBlacklist(
    actor: AuthenticatedActor,
    dto: CreateBlacklistEntryDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<BlacklistedMemberWire>>> {
    this.assertUuid(dto.memberId, true);
    const cleanReason = sanitizePlainText(dto.reason).trim();
    if (cleanReason.length < BLACKLIST_LIMITS.MIN_REASON_LENGTH) {
      throw new BlacklistInvalidReasonException();
    }
    const normalizedBranches = normalizeScopeBranches(dto.scope, dto.assignedGyms);
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST /api/v1/admin/blacklist',
        idempotencyKey,
        payload: { memberId: dto.memberId, reason: cleanReason, scope: dto.scope, assignedGyms: [...normalizedBranches].sort() },
      },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const member = await this.readRepo.findMemberRef(session.manager, gymId, dto.memberId);
            if (!member) throw new BlacklistMemberNotFoundException();
            if (dto.scope === BlacklistScope.SPECIFIC) {
              const found = await this.readRepo.findBranchRefs(session.manager, gymId, normalizedBranches);
              if (found.length !== normalizedBranches.length) throw new BlacklistBranchNotFoundException();
            }

            const nowIso = new Date().toISOString();
            const history = [{ action: 'ADDED', actor: actor.role, timestamp: nowIso, note: cleanReason }];
            const ownerBranchId = dto.scope === BlacklistScope.SPECIFIC ? (normalizedBranches[0] ?? member.branch_id) : member.branch_id;
            const id = await this.writeRepo.insertEntry(session.manager, {
              gymId, branchId: ownerBranchId, memberId: member.id, reason: cleanReason,
              blacklistedByUserId: actor.userId, blacklistedByLabel: actor.role,
              scope: dto.scope, assignedBranchIds: normalizedBranches, isActive: true, liftedAt: null, history,
            });
            if (dto.scope === BlacklistScope.GLOBAL) {
              await this.writeRepo.syncMemberBlacklistStatus(session.manager, gymId, member.id, true);
            }
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: BLACKLIST_EVENTS.ADDED, gymId, branchId: ownerBranchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { memberId: member.id, scope: dto.scope, assignedBranchIds: normalizedBranches, isActive: true },
              eventPayload: { blacklistEntryId: id, memberId: member.id, scope: dto.scope, assignedBranchIds: normalizedBranches, isActive: true },
            });
            const row = await this.readRepo.findById(gymId, id, session.manager);
            if (!row) throw new BlacklistMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return mapBlacklistRowToWire(row);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: BLACKLIST_MESSAGES.ADDED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'add', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a blacklist entry atomically with outbox event + audit log (returns `data: null`). */
  async removeFromBlacklist(
    actor: AuthenticatedActor,
    entryId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<null>>> {
    this.assertUuid(entryId);
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `DELETE /api/v1/admin/blacklist/${entryId}/remove`, idempotencyKey, payload: { entryId } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, entryId);
            if (!locked) throw new BlacklistNotFoundException();
            const history = appendBlacklistHistory(locked.history, { action: 'REMOVED', actor: actor.role, timestamp: new Date().toISOString(), note: 'Entry removed' });
            const affected = await this.writeRepo.softDeleteEntry(session.manager, gymId, entryId, history);
            if (affected === 0) throw new BlacklistNotFoundException();
            if (locked.scope === BlacklistScope.GLOBAL) {
              await this.writeRepo.syncMemberBlacklistStatus(session.manager, gymId, locked.memberId, false);
            }
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: BLACKLIST_EVENTS.REMOVED, gymId, branchId: locked.branchId, aggregateId: entryId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { isActive: locked.isActive, scope: locked.scope }, newValue: { isActive: false, deleted: true },
              eventPayload: { blacklistEntryId: entryId, memberId: locked.memberId, isActive: false },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: BLACKLIST_MESSAGES.REMOVED, data: null, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'remove', gymId, requestId);
        }
      },
    );
  }

  /** Toggles `isActive` (`true <-> false`) under row lock, guarding unique active-ban constraint (409). */
  async toggleBlacklist(
    actor: AuthenticatedActor,
    entryId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<BlacklistedMemberWire>>> {
    this.assertUuid(entryId);
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/admin/blacklist/${entryId}`, idempotencyKey, payload: { entryId } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, entryId);
            if (!locked) throw new BlacklistNotFoundException();
            const nextActive = !locked.isActive;
            const nextLifted = nextActive ? null : new Date();
            const action = nextActive ? 'ACTIVATED' : 'LIFTED';
            const history = appendBlacklistHistory(locked.history, { action, actor: actor.role, timestamp: new Date().toISOString(), note: `Status set to ${nextActive ? 'ACTIVE' : 'INACTIVE'}` });
            const affected = await this.writeRepo.updateActiveStatus(session.manager, gymId, entryId, nextActive, nextLifted, history);
            if (affected === 0) throw new BlacklistNotFoundException();
            if (locked.scope === BlacklistScope.GLOBAL) {
              await this.writeRepo.syncMemberBlacklistStatus(session.manager, gymId, locked.memberId, nextActive);
            }
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: BLACKLIST_EVENTS.TOGGLED, gymId, branchId: locked.branchId, aggregateId: entryId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { isActive: locked.isActive }, newValue: { isActive: nextActive },
              eventPayload: { blacklistEntryId: entryId, memberId: locked.memberId, isActive: nextActive },
            });
            const row = await this.readRepo.findById(gymId, entryId, session.manager);
            if (!row) throw new BlacklistNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return mapBlacklistRowToWire(row);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: BLACKLIST_MESSAGES.TOGGLED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'toggle', gymId, requestId);
        }
      },
    );
  }

  /** Promotes a blacklist entry to GLOBAL scope (`["all"]`) atomically (idempotent if already GLOBAL). */
  async propagateToAllBranches(
    actor: AuthenticatedActor,
    entryId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<BlacklistedMemberWire>>> {
    this.assertUuid(entryId);
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/admin/blacklist/${entryId}/propagate`, idempotencyKey, payload: { entryId } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, entryId);
            if (!locked) throw new BlacklistNotFoundException();
            if (locked.scope !== BlacklistScope.GLOBAL) {
              const history = appendBlacklistHistory(locked.history, { action: 'PROPAGATED', actor: actor.role, timestamp: new Date().toISOString(), note: 'Propagated to all branches' });
              const affected = await this.writeRepo.propagateScope(session.manager, gymId, entryId, BlacklistScope.GLOBAL, [BLACKLIST_LIMITS.ALL_SENTINEL], history);
              if (affected === 0) throw new BlacklistNotFoundException();
              if (locked.isActive) {
                await this.writeRepo.syncMemberBlacklistStatus(session.manager, gymId, locked.memberId, true);
              }
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: BLACKLIST_EVENTS.PROPAGATED, gymId, branchId: locked.branchId, aggregateId: entryId,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { scope: locked.scope, assignedBranchIds: locked.assignedBranchIds },
                newValue: { scope: BlacklistScope.GLOBAL, assignedBranchIds: [BLACKLIST_LIMITS.ALL_SENTINEL] },
                eventPayload: { blacklistEntryId: entryId, memberId: locked.memberId, scope: BlacklistScope.GLOBAL },
              });
              session.onAfterCommit(() => this.invalidateCache(gymId));
            }
            const row = await this.readRepo.findById(gymId, entryId, session.manager);
            if (!row) throw new BlacklistNotFoundException();
            return mapBlacklistRowToWire(row);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: BLACKLIST_MESSAGES.PROPAGATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'propagate', gymId, requestId);
        }
      },
    );
  }
}
