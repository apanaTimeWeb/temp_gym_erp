// RESPONSIBILITY: Atomic orchestrator queuing idempotent win-back outreach with outbox event and redacted audit log (Rules 8, 41, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_COMM_CHURN_RECOVERY_EVENTS } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery-events.constants';
import {
  CHURN_RECOVERY_CACHE_CONFIG,
  CHURN_RECOVERY_LIMITS,
  CHURN_RECOVERY_MESSAGES,
  CHURN_RECOVERY_PATTERNS,
  WIN_BACK_CAMPAIGN_LABELS,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';
import {
  toWinBackChannelCode,
  toWinBackTierCode,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-domain/manager-communications-churn-recovery.domain';
import {
  ChurnRecoveryContactMissingException,
  ChurnRecoveryInvalidMemberIdException,
  ChurnRecoveryMemberNotFoundException,
  ChurnRecoveryMutationFailedException,
  ChurnRecoverySubjectRequiredException,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-exceptions/manager-communications-churn-recovery.exceptions';
import { toWinBackCampaignWire } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-mappers/manager-communications-churn-recovery.mapper';
import { ManagerCommChurnRecoveryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/manager-communications-churn-recovery-read.repository';
import { ManagerCommChurnRecoveryWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/manager-communications-churn-recovery-write.repository';
import {
  WinBackChannel,
  WinBackOutreachStatus,
  WinBackTemplateTier,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/win-back-outreach.entity';

import type { SendWinBackMessageDto } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-write.dto';
import type { WinBackCampaignWire } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating orchestrator enforcing Rule 103 idempotency, DB member authority, and honest queued status. */
@Injectable()
export class ManagerCommChurnRecoveryOrchestratorService {
  private readonly logger = new Logger(ManagerCommChurnRecoveryOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerCommChurnRecoveryReadRepository,
    private readonly writeRepo: ManagerCommChurnRecoveryWriteRepository,
  ) {}

  private async invalidateCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const verKey = this.redisCache.buildKey(
      CHURN_RECOVERY_CACHE_CONFIG.NAMESPACE,
      scope,
      CHURN_RECOVERY_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), CHURN_RECOVERY_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private assertPayloadPreconditions(dto: SendWinBackMessageDto): void {
    if (!CHURN_RECOVERY_PATTERNS.UUID.test(dto.memberId)) {
      throw new ChurnRecoveryInvalidMemberIdException();
    }
    if (
      dto.channel === 'email' &&
      dto.subject.trim().length < CHURN_RECOVERY_LIMITS.MIN_SUBJECT_EMAIL_LENGTH
    ) {
      throw new ChurnRecoverySubjectRequiredException();
    }
  }

  private rethrowKnownOrFail(error: unknown, gymId: string, requestId: string): never {
    if (
      error instanceof ChurnRecoveryInvalidMemberIdException ||
      error instanceof ChurnRecoveryMemberNotFoundException ||
      error instanceof ChurnRecoverySubjectRequiredException ||
      error instanceof ChurnRecoveryContactMissingException
    ) {
      throw error;
    }
    this.logger.error(
      `Win-back outreach failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new ChurnRecoveryMutationFailedException();
  }

  /** Queues a single win-back outreach record strictly inside caller (gymId, branchId) scope. */
  async sendWinBackMessage(
    actor: AuthenticatedActor,
    dto: SendWinBackMessageDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<WinBackCampaignWire>>> {
    this.assertPayloadPreconditions(dto);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: `${gymId}:${branchId}`,
        endpoint: 'POST /api/v1/manager/communications/win-back',
        idempotencyKey,
        payload: dto,
      },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const member = await this.readRepo.findMemberForWinBack(
              session.manager,
              gymId,
              branchId,
              dto.memberId,
            );
            if (!member) throw new ChurnRecoveryMemberNotFoundException();
            if (dto.channel === 'email' && (!member.email || member.email.trim().length === 0)) {
              throw new ChurnRecoveryContactMissingException();
            }

            const now = new Date();
            const channelEnum = toWinBackChannelCode(dto.channel) as WinBackChannel;
            const tierEnum = toWinBackTierCode(dto.templateTier) as WinBackTemplateTier;
            const cleanSubject = dto.subject.trim().length > 0 ? dto.subject.trim() : null;

            const id = await this.writeRepo.insertOutreach(session.manager, {
              gymId,
              branchId,
              memberId: member.id,
              memberName: member.full_name,
              channel: channelEnum,
              templateTier: tierEnum,
              subject: cleanSubject,
              message: dto.message,
              status: WinBackOutreachStatus.SCHEDULED,
              sentById: actor.userId,
              sentByName: WIN_BACK_CAMPAIGN_LABELS.DEFAULT_SENDER,
              recipientCount: 1,
              sentCount: 0,
              deliveredCount: 0,
              failedCount: 0,
              sentAt: now,
              scheduledAt: now,
            });

            // Redact raw phone/email from durable outbox events & audit logs (Rule 30, Rule 35).
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_COMM_CHURN_RECOVERY_EVENTS.WIN_BACK_REQUESTED,
              gymId,
              branchId,
              aggregateId: id,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              newValue: {
                memberId: member.id,
                channel: channelEnum,
                templateTier: tierEnum,
                status: WinBackOutreachStatus.SCHEDULED,
              },
              eventPayload: {
                outreachId: id,
                memberId: member.id,
                channel: channelEnum,
                templateTier: tierEnum,
                status: WinBackOutreachStatus.SCHEDULED,
              },
            });

            const persisted = await this.readRepo.findOutreachById(gymId, branchId, id, session.manager);
            if (!persisted) throw new ChurnRecoveryMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId, branchId));
            return toWinBackCampaignWire(persisted);
          });

          return {
            statusCode: HttpStatus.CREATED,
            body: {
              success: true,
              message: CHURN_RECOVERY_MESSAGES.WIN_BACK_QUEUED,
              data,
              requestId,
            },
          };
        } catch (error) {
          this.rethrowKnownOrFail(error, gymId, requestId);
        }
      },
    );
  }
}
