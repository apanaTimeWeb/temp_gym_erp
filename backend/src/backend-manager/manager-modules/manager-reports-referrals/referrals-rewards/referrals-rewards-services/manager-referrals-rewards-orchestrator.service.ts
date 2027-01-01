// RESPONSIBILITY: Atomic orchestrator for referral creation and reward claim mutations (Rules 8, 41, 103, 106, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> afterCommit cache bump.

import { ConflictException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_REFERRALS_REWARDS_EVENTS } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards-events.constants';
import {
  REFERRAL_CACHE_CONFIG,
  REFERRAL_DEFAULT_CURRENCY,
  REFERRAL_MESSAGES,
  REFERRAL_PATTERNS,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards.constants';
import {
  assertReferralClaimable,
  isPgUniqueViolation,
  normalizeRefereePhone,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-domain/manager-referrals-rewards.domain';
import {
  ReferralDuplicatePhoneException,
  ReferralInvalidIdException,
  ReferralMutationFailedException,
  ReferralNotEligibleForClaimException,
  ReferralNotFoundException,
  ReferralReferrerBlacklistedException,
  ReferralReferrerNotFoundException,
  ReferralRewardAlreadyClaimedException,
  ReferralRewardExpiredException,
  ReferralSourceNotFoundException,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-exceptions/manager-referrals-rewards.exceptions';
import {
  toReferralDomain,
  toReferralWire,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-mappers/manager-referrals-rewards.mapper';
import { ManagerReferralsRewardsReadRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/manager-referrals-rewards-read.repository';
import { ManagerReferralsRewardsWriteRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/manager-referrals-rewards-write.repository';
import {
  ReferralRewardStatus,
  ReferralRewardType,
  ReferralStatus,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';

import type { CreateReferralDto } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-dto/manager-referrals-rewards-write.dto';
import type { ReferralWire } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, row locks, reward eligibility & outbox events. */
@Injectable()
export class ManagerReferralsRewardsOrchestratorService {
  private readonly logger = new Logger(ManagerReferralsRewardsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerReferralsRewardsReadRepository,
    private readonly writeRepo: ManagerReferralsRewardsWriteRepository,
  ) {}

  private async invalidateListCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const verKey = this.redisCache.buildKey(
      REFERRAL_CACHE_CONFIG.NAMESPACE,
      scope,
      REFERRAL_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), REFERRAL_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (error instanceof HttpException) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new ReferralDuplicatePhoneException();
    this.logger.error(
      `Referral ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new ReferralMutationFailedException();
  }

  /** Logs a new PENDING referral inside caller branch after validating referrer member and phone uniqueness. */
  async createReferral(
    actor: AuthenticatedActor,
    dto: CreateReferralDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<ReferralWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const phone = normalizeRefereePhone(dto.refereePhone);

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: `${gymId}:${branchId}`,
        endpoint: 'POST /api/v1/manager/referrals',
        idempotencyKey,
        payload: dto,
      },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const referrer = await this.readRepo.findReferrerMember(
              session.manager,
              gymId,
              branchId,
              dto.referrerId,
            );
            if (!referrer) throw new ReferralReferrerNotFoundException();
            if (referrer.status === 'BLACKLISTED' || referrer.isBlacklisted) throw new ReferralReferrerBlacklistedException();
            const refereeBlocked = await this.readRepo.isPhoneBlacklistedInBranch(session.manager, gymId, branchId, phone);
            if (refereeBlocked) {
              throw new ConflictException({
                message: 'Blacklisted phone numbers cannot be referred.',
                error: 'CONFLICT',
                errorCode: 'REFERRALS.REFEREE.BLACKLISTED',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            const refDigits = (referrer.phone ?? '').replace(/\D/g, '');
            const refereeDigits = phone.replace(/\D/g, '');
            const samePhone =
              refDigits.length >= 10 && refereeDigits.length >= 10
                ? refDigits.slice(-10) === refereeDigits.slice(-10)
                : refDigits.length > 0 && refDigits === refereeDigits;
            if (samePhone) {
              throw new HttpException(
                { message: 'A member cannot refer their own phone number.', error: 'VALIDATION_ERROR', errorCode: 'REFERRALS.REFERRAL.SELF_REFERRAL_FORBIDDEN', statusCode: HttpStatus.BAD_REQUEST },
                HttpStatus.BAD_REQUEST,
              );
            }

            if (dto.sourceId) {
              const sourceOk = await this.readRepo.doesReferralSourceExist(
                session.manager,
                gymId,
                dto.sourceId,
              );
              if (!sourceOk) throw new ReferralSourceNotFoundException();
            }

            const rewardMinor = dto.rewardMinor ?? 0;
            const currency = dto.currency ?? REFERRAL_DEFAULT_CURRENCY;
            const rewardType = dto.rewardType ?? ReferralRewardType.CASH;
            const id = await this.writeRepo.insertReferral(session.manager, {
              gymId,
              branchId,
              referrerMemberId: referrer.id,
              sourceId: dto.sourceId ?? null,
              referredName: dto.refereeName,
              refereePhone: phone,
              status: ReferralStatus.PENDING,
              rewardStatus: ReferralRewardStatus.NOT_APPLICABLE,
              rewardType,
              rewardMinor,
              currency,
              rewardExpiryDate: null,
              convertedAt: null,
              planJoined: null,
              claimedAt: null,
              claimedById: null,
              createdById: actor.userId,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_REFERRALS_REWARDS_EVENTS.CREATED,
              gymId,
              branchId,
              aggregateId: id,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              oldValue: null,
              newValue: { status: ReferralStatus.PENDING, rewardMinor, currency, rewardType },
              eventPayload: {
                referralId: id,
                referrerMemberId: referrer.id,
                rewardMinor,
                currency,
                rewardType,
              },
            });
            const created = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!created) throw new ReferralMutationFailedException();
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
            return toReferralWire(toReferralDomain(created));
          });
          return {
            statusCode: HttpStatus.CREATED,
            body: { success: true, message: REFERRAL_MESSAGES.CREATED, data, requestId },
          };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Atomically claims an eligible referral reward using row lock + conditional update (double-claim safe). */
  async claimReward(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<ReferralWire>>> {
    if (!REFERRAL_PATTERNS.UUID.test(id)) throw new ReferralInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const tz =
      typeof this.readRepo.getTenantTimezone === 'function'
        ? await this.readRepo.getTenantTimezone(gymId)
        : 'Asia/Kolkata';
    const todayTenantDate = formatDateInTimezone(new Date(), tz);

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: `${gymId}:${branchId}`,
        endpoint: `POST /api/v1/manager/referrals/${id}/claim`,
        idempotencyKey,
        payload: { id },
      },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new ReferralNotFoundException();
            const referrerBlocked = await this.readRepo.isMemberBlacklistedInBranch(
              session.manager,
              gymId,
              branchId,
              locked.referrerMemberId,
            );
            if (referrerBlocked) throw new ReferralReferrerBlacklistedException();
            assertReferralClaimable(
              locked.status,
              locked.rewardStatus,
              locked.rewardExpiryDate,
              todayTenantDate,
            );
            const affected = await this.writeRepo.claimRewardConditionally(
              session.manager,
              gymId,
              branchId,
              id,
              actor.userId,
            );
            if (affected === 0) throw new ReferralNotEligibleForClaimException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_REFERRALS_REWARDS_EVENTS.REWARD_CLAIMED,
              gymId,
              branchId,
              aggregateId: id,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              oldValue: { rewardStatus: locked.rewardStatus },
              newValue: { rewardStatus: ReferralRewardStatus.CLAIMED, rewardMinor: locked.rewardMinor, currency: locked.currency },
              eventPayload: {
                referralId: id,
                referrerMemberId: locked.referrerMemberId,
                rewardMinor: locked.rewardMinor,
                currency: locked.currency,
                rewardType: locked.rewardType,
              },
            });
            const updated = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!updated) throw new ReferralNotFoundException();
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
            return toReferralWire(toReferralDomain(updated));
          });
          return {
            statusCode: HttpStatus.OK,
            body: { success: true, message: REFERRAL_MESSAGES.CLAIMED, data, requestId },
          };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'claim', gymId, requestId);
        }
      },
    );
  }
}
