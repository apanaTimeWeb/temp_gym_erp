// RESPONSIBILITY: Atomic orchestrator for POST /api/v1/admin/subscriptions/upgradePlan with Rule 103 idempotency, MASTER_DB upgrade request, outbox event, and onAfterCommit cache bump.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(MASTER_DB) -> onAfterCommit cache bump.

import { ConflictException, HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SUB_PLANS_CACHE_CONFIG,
  SUB_PLANS_EVENTS,
  SUB_PLANS_LIMITS,
  SUB_PLANS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-constants/admin-billing-subscription-plans.constants';
import { assertPlanUuid } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-domain/admin-billing-subscription-plans.domain';
import {
  SubPlansAlreadyCurrentException,
  SubPlansInvalidIdException,
  SubPlansMutationFailedException,
  SubPlansNotFoundException,
  SubPlansUpgradePendingException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-exceptions/admin-billing-subscription-plans.exceptions';
import { AdminBillingSubscriptionPlansWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-repositories/admin-billing-subscription-plans-write.repository';

import type { UpgradeSubscriptionPlanDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-dto/admin-billing-subscription-plans-write.dto';
import type { SaasPlanUpgradeResult } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-types/admin-billing-subscription-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Creates durable PENDING upgrade requests without auto-activating unpaid subscriptions. */
@Injectable()
export class AdminBillingSubscriptionPlansOrchestratorService {
  private readonly logger = new Logger(AdminBillingSubscriptionPlansOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: AdminBillingSubscriptionPlansWriteRepository,
    private readonly redisCache: RedisCacheService,
    @Optional() private readonly tenantDbManager?: TenantDataSourceManagerService,
  ) {}

  private async assertTargetPlanQuotaFitsUsage(
    masterManager: { query: (sql: string, params?: unknown[]) => Promise<unknown> },
    gymId: string,
    targetPlanId: string,
  ): Promise<void> {
    if (!this.tenantDbManager) return;
    const planRows = (await masterManager.query(
      `SELECT "member_limit", "max_staff", "branch_limit"
       FROM "platform_saas_plans"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL
       LIMIT 1`,
      [targetPlanId],
    )) as Array<{ member_limit?: number | null; max_staff?: number | null; branch_limit?: number | null }>;
    const plan = planRows[0];
    if (!plan) return;
    const tds = await this.tenantDbManager.getCurrentTenantDataSource();
    const counts = (await tds.query(
      `SELECT
         (SELECT COUNT(*)::int FROM "members" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL) AS "members",
         (SELECT COUNT(*)::int FROM "staff" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL) AS "staff",
         (SELECT COUNT(*)::int FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL) AS "branches"`,
      [gymId],
    )) as Array<{ members: number; staff: number; branches: number }>;
    const u = counts[0];
    if (!u) return;
    const exceeded: string[] = [];
    if (plan.member_limit && plan.member_limit > 0 && Number(u.members) > plan.member_limit) {
      exceeded.push(`members ${u.members}/${plan.member_limit}`);
    }
    if (plan.max_staff && plan.max_staff > 0 && Number(u.staff) > plan.max_staff) {
      exceeded.push(`staff ${u.staff}/${plan.max_staff}`);
    }
    if (plan.branch_limit && plan.branch_limit > 0 && Number(u.branches) > plan.branch_limit) {
      exceeded.push(`branches ${u.branches}/${plan.branch_limit}`);
    }
    if (exceeded.length > 0) {
      throw new ConflictException({
        message: `Target plan limits are below current usage (${exceeded.join(', ')}).`,
        error: 'CONFLICT',
        errorCode: 'SUB_PLANS.QUOTA.EXCEEDED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
  }

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(SUB_PLANS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), SUB_PLANS_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  async requestUpgrade(
    actor: AuthenticatedActor,
    dto: UpgradeSubscriptionPlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<SaasPlanUpgradeResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const requestedPlanId = assertPlanUuid(dto.planId);
    const note = dto.note ? sanitizePlainText(dto.note).slice(0, SUB_PLANS_LIMITS.MAX_NOTE_LENGTH) || null : null;
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce<SaasPlanUpgradeResult>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST:/api/v1/admin/subscriptions/upgradePlan',
        idempotencyKey,
        payload: { requestedPlanId, note },
      },
      async () => {
        try {
          await this.unitOfWork.execute(dataSource, async (session) => {
            const exists = await this.writeRepo.existsPublicActivePlan(session.manager, requestedPlanId);
            if (!exists) throw new SubPlansNotFoundException();

            const currentPlanId = await this.writeRepo.findCurrentPlanIdLocked(session.manager, gymId);
            if (currentPlanId === requestedPlanId) throw new SubPlansAlreadyCurrentException();

            const pending = await this.writeRepo.hasPendingUpgradeRequest(session.manager, gymId);
            if (pending) throw new SubPlansUpgradePendingException();

            await this.assertTargetPlanQuotaFitsUsage(session.manager, gymId, requestedPlanId);

            const upgradeRequestId = generateUuidV4();
            await this.writeRepo.insertUpgradeRequest(session.manager, {
              id: upgradeRequestId,
              gymId,
              currentPlanId,
              requestedPlanId,
              requestedByUserId: actor.userId,
              note,
            });
            const snapshot = { upgradeRequestId, currentPlanId, requestedPlanId, note };
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId,
              actorId: actor.userId,
              actorRole: actor.role,
              aggregateId: upgradeRequestId,
              correlationId: requestId,
              eventName: SUB_PLANS_EVENTS.UPGRADE_REQUESTED,
              eventPayload: snapshot,
              newValue: snapshot,
            });
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });

          return {
            statusCode: HttpStatus.OK,
            body: { success: true, message: SUB_PLANS_MESSAGES.UPGRADE_REQUESTED, data: null, requestId },
          };
        } catch (error) {
          if (error instanceof HttpException) { throw error; }
          this.logger.error(`Subscription plan upgrade failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new SubPlansMutationFailedException();
        }
      },
    );
  }
}
