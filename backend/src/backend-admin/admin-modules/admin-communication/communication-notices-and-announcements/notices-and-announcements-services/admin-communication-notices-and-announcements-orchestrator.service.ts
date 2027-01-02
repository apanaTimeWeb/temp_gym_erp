// RESPONSIBILITY: Atomic orchestrator for POST/PATCH/DELETE/pin announcements with Rule 103 idempotency, audience safety, outbox events, and afterCommit cache bump.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(announcements + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  ANNOUNCEMENTS_CACHE_CONFIG,
  ANNOUNCEMENTS_EVENTS,
  ANNOUNCEMENTS_LIMITS,
  ANNOUNCEMENTS_MESSAGES,
  ANNOUNCEMENTS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-constants/admin-communication-notices-and-announcements.constants';
import {
  deriveAnnouncementStatus,
  normalizeAnnouncementAudience,
  normalizeTargetBranchIds,
  parseAnnouncementWindow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-domain/admin-communication-notices-and-announcements.domain';
import {
  AnnouncementsBranchNotFoundException,
  AnnouncementsInvalidAudienceException,
  AnnouncementsInvalidContentException,
  AnnouncementsInvalidDatesException,
  AnnouncementsInvalidIdException,
  AnnouncementsMutationFailedException,
  AnnouncementsNotFoundException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-exceptions/admin-communication-notices-and-announcements.exceptions';
import { mapAnnouncementRow } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-mappers/admin-communication-notices-and-announcements.mapper';
import { AdminCommNoticesReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/admin-communication-notices-and-announcements-read.repository';
import { AdminCommNoticesWriteRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/admin-communication-notices-and-announcements-write.repository';
import { AnnouncementStatus } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';

import type { UpsertAnnouncementDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-dto/admin-communication-notices-and-announcements-write.dto';
import type {
  AnnouncementDeleteResult,
  AnnouncementSingleResult,
  AnnouncementWritePayload,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-types/admin-communication-notices-and-announcements.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Mutating orchestrator guaranteeing audience safety, tenant branch ownership, idempotency, and outbox atomicity. */
@Injectable()
export class AdminCommNoticesOrchestratorService {
  private readonly logger = new Logger(AdminCommNoticesOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminCommNoticesReadRepository,
    private readonly writeRepo: AdminCommNoticesWriteRepository,
    private readonly redisCache: RedisCacheService,
    @Optional() private readonly masterDb?: MasterDataSourceProvider,
  ) {}

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const key = this.redisCache.buildKey(ANNOUNCEMENTS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(key, generateUuidV4(), ANNOUNCEMENTS_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private async bumpManagerInboxVersions(gymId: string, branchIds: readonly string[], recipientUserIds: readonly string[]): Promise<void> {
    if (recipientUserIds.length === 0 || branchIds.length === 0) return;
    const version = generateUuidV4();
    const tasks: Array<Promise<void>> = [];
    for (const userId of recipientUserIds) {
      for (const branchId of branchIds) {
        const key = this.redisCache.buildKey('manager-notifs-inbox', `${gymId}:${branchId}:${userId}`, 'inbox:ver');
        tasks.push(this.redisCache.set(key, version, ANNOUNCEMENTS_CACHE_CONFIG.TTL_SECONDS * 24));
      }
    }
    await Promise.all(tasks);
  }

  private mapPriorityToSeverity(priority: string): 'INFO' | 'WARNING' | 'CRITICAL' {
    if (priority === 'HIGH') return 'CRITICAL';
    if (priority === 'MEDIUM') return 'WARNING';
    return 'INFO';
  }

  private async resolveFanOutRecipients(
    manager: Parameters<AdminCommNoticesWriteRepository['findTenantRecipientUserIds']>[0],
    gymId: string,
    audience: readonly string[],
    targetBranchIds: readonly string[],
    actorUserId: string,
  ): Promise<string[]> {
    const ids = new Set<string>(
      await this.writeRepo.findTenantRecipientUserIds(manager, gymId, audience, targetBranchIds),
    );
    const hasAll = audience.includes('ALL');
    const roles: string[] = [];
    if (hasAll || audience.includes('STAFF')) roles.push('MANAGER', 'TRAINER', 'STAFF');
    else if (audience.includes('TRAINERS')) roles.push('TRAINER');
    if (this.masterDb && roles.length > 0) {
      try {
        const masterDs = await this.masterDb.getDataSource();
        const params: unknown[] = [gymId, roles];
        let branchPredicate = '';
        if (targetBranchIds.length > 0) {
          params.push(targetBranchIds);
          branchPredicate = ` AND ("branch_id" = ANY($${params.length}::uuid[]) OR "branch_id" IS NULL)`;
        }
        const rows = (await masterDs.query(
          `SELECT DISTINCT "user_id" FROM "auth_user_tenant_memberships"
           WHERE "gym_id" = $1::uuid AND "role"::text = ANY($2::text[]) AND "is_active" = true AND "deleted_at" IS NULL${branchPredicate}`,
          params,
        )) as Array<{ user_id?: string }>;
        for (const r of rows) if (r.user_id) ids.add(r.user_id);
      } catch (err) {
        this.logger.warn(`MASTER_DB fan-out lookup skipped gymId=${gymId} err=${err instanceof Error ? err.name : 'unknown'}`);
      }
    }
    ids.delete(actorUserId);
    return [...ids];
  }

  private assertUuid(id: string): string {
    const trimmed = id.trim();
    if (!ANNOUNCEMENTS_PATTERNS.UUID.test(trimmed)) throw new AnnouncementsInvalidIdException();
    return trimmed.toLowerCase();
  }

  private rethrowOrWrap(error: unknown, requestId: string, gymId: string, op: string): never {
    if (
      error instanceof AnnouncementsInvalidIdException ||
      error instanceof AnnouncementsInvalidContentException ||
      error instanceof AnnouncementsInvalidAudienceException ||
      error instanceof AnnouncementsInvalidDatesException ||
      error instanceof AnnouncementsBranchNotFoundException ||
      error instanceof AnnouncementsNotFoundException
    ) { throw error; }
    this.logger.error(`Announcement ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new AnnouncementsMutationFailedException();
  }

  private async prepareWritePayload(gymId: string, actor: AuthenticatedActor, dto: UpsertAnnouncementDto): Promise<AnnouncementWritePayload> {
    const title = sanitizePlainText(dto.title).slice(0, ANNOUNCEMENTS_LIMITS.MAX_TITLE_LENGTH).trim();
    const body = sanitizePlainText(dto.body).slice(0, ANNOUNCEMENTS_LIMITS.MAX_BODY_LENGTH).trim();
    if (!title || !body) throw new AnnouncementsInvalidContentException();
    const audience = normalizeAnnouncementAudience(dto.audience);
    const targetBranchIds = normalizeTargetBranchIds(dto.gymIds);
    const { publishedAt, expiresAt } = parseAnnouncementWindow(dto.publishedAt, dto.expiresAt);
    const activeBranches = await this.readRepo.findActiveBranchesByIds(gymId, targetBranchIds);
    if (activeBranches.length !== targetBranchIds.length) throw new AnnouncementsBranchNotFoundException();
    return {
      gymId,
      primaryBranchId: targetBranchIds.length === 1 ? (targetBranchIds[0] ?? null) : null,
      title,
      body,
      priority: dto.priority,
      status: deriveAnnouncementStatus(publishedAt, expiresAt, dto.status === AnnouncementStatus.DRAFT),
      audience,
      targetBranchIds,
      publishedAt,
      expiresAt,
      isPinned: dto.isPinned,
      actorId: actor.userId,
      actorName: actor.role,
    };
  }

  async create(actor: AuthenticatedActor, dto: UpsertAnnouncementDto, key: string | undefined): Promise<IdempotencyResult<AnnouncementSingleResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<AnnouncementSingleResult>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST:/api/v1/admin/announcements', idempotencyKey: key, payload: dto },
      async () => {
        try {
          const payload = await this.prepareWritePayload(gymId, actor, dto);
          let createdId = '';
          await this.unitOfWork.execute(dataSource, async (session) => {
            createdId = await this.writeRepo.insertAnnouncement(session.manager, payload);
            let fannedOutCount = 0;
            let fannedOutRecipients: string[] = [];
            if (payload.status === AnnouncementStatus.ACTIVE) {
              fannedOutRecipients = await this.resolveFanOutRecipients(
                session.manager,
                gymId,
                payload.audience,
                payload.targetBranchIds,
                actor.userId,
              );
              fannedOutCount = await this.writeRepo.insertNotificationsFanOut(session.manager, {
                gymId,
                branchId: payload.primaryBranchId,
                recipientUserIds: fannedOutRecipients,
                title: payload.title,
                body: payload.body,
                severity: this.mapPriorityToSeverity(payload.priority),
              });
            }
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId, branchId: payload.primaryBranchId, actorId: actor.userId, actorRole: actor.role,
              aggregateId: createdId, correlationId: requestId, eventName: ANNOUNCEMENTS_EVENTS.CREATED,
              eventPayload: { title: payload.title, priority: payload.priority, status: payload.status, audience: payload.audience, targetBranchIds: payload.targetBranchIds, fannedOutCount },
              oldValue: null, newValue: { title: payload.title, status: payload.status, isPinned: payload.isPinned, fannedOutCount },
            });
            session.onAfterCommit(async () => {
              await this.bumpCacheVersion(gymId);
              if (fannedOutRecipients.length > 0) {
                await this.bumpManagerInboxVersions(gymId, payload.targetBranchIds, fannedOutRecipients);
              }
            });
          });
          const saved = await this.readRepo.findById(gymId, createdId);
          if (!saved) throw new AnnouncementsMutationFailedException();
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: ANNOUNCEMENTS_MESSAGES.CREATED, data: mapAnnouncementRow(saved), requestId } };
        } catch (error) {
          this.rethrowOrWrap(error, requestId, gymId, 'create');
        }
      },
    );
  }

  async update(actor: AuthenticatedActor, idRaw: string, dto: UpsertAnnouncementDto, key: string | undefined): Promise<IdempotencyResult<AnnouncementSingleResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const id = this.assertUuid(idRaw);
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<AnnouncementSingleResult>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH:/api/v1/admin/announcements/${id}`, idempotencyKey: key, payload: dto },
      async () => {
        try {
          const payload = await this.prepareWritePayload(gymId, actor, dto);
          await this.unitOfWork.execute(dataSource, async (session) => {
            const locked = await this.writeRepo.lockById(session.manager, gymId, id);
            if (!locked) throw new AnnouncementsNotFoundException();
            const sameAudience =
              Array.isArray(locked.audience) &&
              JSON.stringify([...locked.audience].sort()) === JSON.stringify([...payload.audience].sort());
            const sameBranches =
              Array.isArray(locked.targetBranchIds) &&
              JSON.stringify([...locked.targetBranchIds].sort()) === JSON.stringify([...payload.targetBranchIds].sort());
            const sameDates =
              (locked.publishedAt ? new Date(locked.publishedAt).getTime() : null) === payload.publishedAt.getTime() &&
              (locked.expiresAt ? new Date(locked.expiresAt).getTime() : null) === payload.expiresAt.getTime();
            const unchanged =
              locked.body !== undefined &&
              locked.title === payload.title &&
              locked.body === payload.body &&
              locked.priority === payload.priority &&
              locked.status === payload.status &&
              locked.isPinned === payload.isPinned &&
              sameAudience &&
              sameBranches &&
              sameDates;
            if (unchanged) return;
            await this.writeRepo.updateAnnouncement(session.manager, gymId, id, payload);
            let fannedOutRecipients: string[] = [];
            let fannedOutCount = 0;
            if (locked.status !== AnnouncementStatus.ACTIVE && payload.status === AnnouncementStatus.ACTIVE) {
              fannedOutRecipients = await this.resolveFanOutRecipients(
                session.manager,
                gymId,
                payload.audience,
                payload.targetBranchIds,
                actor.userId,
              );
              fannedOutCount = await this.writeRepo.insertNotificationsFanOut(session.manager, {
                gymId,
                branchId: payload.primaryBranchId,
                recipientUserIds: fannedOutRecipients,
                title: payload.title,
                body: payload.body,
                severity: this.mapPriorityToSeverity(payload.priority),
              });
            }
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId, branchId: payload.primaryBranchId, actorId: actor.userId, actorRole: actor.role,
              aggregateId: id, correlationId: requestId, eventName: ANNOUNCEMENTS_EVENTS.UPDATED,
              eventPayload: { title: payload.title, priority: payload.priority, status: payload.status, audience: payload.audience, targetBranchIds: payload.targetBranchIds, fannedOutCount },
              oldValue: { title: locked.title, status: locked.status, isPinned: locked.isPinned },
              newValue: { title: payload.title, status: payload.status, isPinned: payload.isPinned, fannedOutCount },
            });
            session.onAfterCommit(async () => {
              await this.bumpCacheVersion(gymId);
              if (fannedOutRecipients.length > 0) {
                await this.bumpManagerInboxVersions(gymId, payload.targetBranchIds, fannedOutRecipients);
              }
            });
          });
          const saved = await this.readRepo.findById(gymId, id);
          if (!saved) throw new AnnouncementsNotFoundException();
          return { statusCode: HttpStatus.OK, body: { success: true, message: ANNOUNCEMENTS_MESSAGES.UPDATED, data: mapAnnouncementRow(saved), requestId } };
        } catch (error) {
          this.rethrowOrWrap(error, requestId, gymId, 'update');
        }
      },
    );
  }

  async remove(actor: AuthenticatedActor, idRaw: string, key: string | undefined): Promise<IdempotencyResult<AnnouncementDeleteResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const id = this.assertUuid(idRaw);
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<AnnouncementDeleteResult>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `DELETE:/api/v1/admin/announcements/${id}`, idempotencyKey: key, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(dataSource, async (session) => {
            const locked = await this.writeRepo.lockById(session.manager, gymId, id);
            if (!locked) throw new AnnouncementsNotFoundException();
            await this.writeRepo.softDeleteAnnouncement(session.manager, gymId, id);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId, branchId: null, actorId: actor.userId, actorRole: actor.role,
              aggregateId: id, correlationId: requestId, eventName: ANNOUNCEMENTS_EVENTS.DELETED,
              eventPayload: { id, title: locked.title }, oldValue: { deleted: false, status: locked.status }, newValue: { deleted: true },
            });
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: ANNOUNCEMENTS_MESSAGES.DELETED, data: null, requestId } };
        } catch (error) {
          this.rethrowOrWrap(error, requestId, gymId, 'delete');
        }
      },
    );
  }

  async togglePin(actor: AuthenticatedActor, idRaw: string, key: string | undefined): Promise<IdempotencyResult<AnnouncementSingleResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const id = this.assertUuid(idRaw);
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<AnnouncementSingleResult>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH:/api/v1/admin/announcements/${id}/pin`, idempotencyKey: key, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(dataSource, async (session) => {
            const locked = await this.writeRepo.lockById(session.manager, gymId, id);
            if (!locked) throw new AnnouncementsNotFoundException();
            const nextPinned = !locked.isPinned;
            await this.writeRepo.setPinned(session.manager, gymId, id, nextPinned);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId, branchId: null, actorId: actor.userId, actorRole: actor.role,
              aggregateId: id, correlationId: requestId, eventName: ANNOUNCEMENTS_EVENTS.PIN_TOGGLED,
              eventPayload: { id, isPinned: nextPinned }, oldValue: { isPinned: locked.isPinned }, newValue: { isPinned: nextPinned },
            });
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });
          const saved = await this.readRepo.findById(gymId, id);
          if (!saved) throw new AnnouncementsNotFoundException();
          return { statusCode: HttpStatus.OK, body: { success: true, message: ANNOUNCEMENTS_MESSAGES.PIN_TOGGLED, data: mapAnnouncementRow(saved), requestId } };
        } catch (error) {
          this.rethrowOrWrap(error, requestId, gymId, 'togglePin');
        }
      },
    );
  }
}
