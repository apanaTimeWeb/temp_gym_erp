// RESPONSIBILITY: Atomic orchestrator for createPlan, updatePlan, and deletePlan with Rule 103 idempotency, outbox events, and afterCommit cache invalidation.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(FOR UPDATE + ref guard + audit + outbox) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PLANS_CACHE_CONFIG,
  PLANS_EVENTS,
  PLANS_LIMITS,
  PLANS_MESSAGES,
  PLANS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';
import {
  assertIsoCurrency,
  assertNonEmptyPlanFeatures,
  generatePlanCode,
  isPgUniqueViolation,
  resolveTaxRateBps,
  sanitizeAndAssertPlanCode,
  sanitizeAndAssertPlanName,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-domain/admin-billing-plans-catalog.domain';
import {
  PlansDuplicateCodeException,
  PlansInvalidCodeException,
  PlansInvalidCurrencyException,
  PlansInvalidFeaturesException,
  PlansInvalidIdException,
  PlansInvalidNameException,
  PlansInvalidTaxRateException,
  PlansInUseException,
  PlansMutationFailedException,
  PlansNotFoundException,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-exceptions/admin-billing-plans-catalog.exceptions';
import { mapPlanRowToWire } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-mappers/admin-billing-plans-catalog.mapper';
import { AdminBillingPlansCatalogReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/admin-billing-plans-catalog-read.repository';
import { AdminBillingPlansCatalogWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/admin-billing-plans-catalog-write.repository';

import type {
  CreatePlanDto,
  UpdatePlanDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-dto/admin-billing-plans-catalog-write.dto';
import type { MembershipPlanEntity } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/membership-plan.entity';
import type { PlanWire } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow coordinator strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminBillingPlansCatalogOrchestratorService {
  private readonly logger = new Logger(AdminBillingPlansCatalogOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminBillingPlansCatalogReadRepository,
    private readonly writeRepo: AdminBillingPlansCatalogWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async invalidateCache(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(PLANS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), PLANS_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof PlansInvalidIdException ||
      error instanceof PlansInvalidCurrencyException ||
      error instanceof PlansInvalidTaxRateException ||
      error instanceof PlansInvalidNameException ||
      error instanceof PlansInvalidCodeException ||
      error instanceof PlansInvalidFeaturesException ||
      error instanceof PlansNotFoundException ||
      error instanceof PlansDuplicateCodeException ||
      error instanceof PlansInUseException
    ) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new PlansDuplicateCodeException();
    this.logger.error(
      `Plans ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new PlansMutationFailedException();
  }

  /** Creates a membership plan atomically with Rule 109 minor units, outbox event, and audit row. */
  async createPlan(
    actor: AuthenticatedActor,
    dto: CreatePlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<PlanWire>>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const currency = assertIsoCurrency(dto.currency ?? PLANS_LIMITS.DEFAULT_CURRENCY);
    const taxRateBps = resolveTaxRateBps(dto.taxRateBps, dto.taxRate) ?? 0;
    const cleanName = sanitizeAndAssertPlanName(dto.name);
    const cleanCode = dto.code !== undefined ? sanitizeAndAssertPlanCode(dto.code) : generatePlanCode(cleanName);
    const features = assertNonEmptyPlanFeatures(dto.features);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    const normalizedCreatePayload = {
      ...dto,
      name: cleanName,
      code: cleanCode,
      description: dto.description ? sanitizePlainText(dto.description) : undefined,
      currency,
      features,
      taxRateBps,
    };
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/admin/plans/createPlan', idempotencyKey, payload: normalizedCreatePayload },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const id = await this.writeRepo.insertPlan(session.manager, {
              gymId, code: cleanCode, name: cleanName,
              description: dto.description ? sanitizePlainText(dto.description) : null,
              tier: dto.tier, currency, durationDays: dto.durationDays ?? PLANS_LIMITS.DEFAULT_DURATION_DAYS,
              priceMinor: dto.price1Month, price1MonthMinor: dto.price1Month, price3MonthMinor: dto.price3Month,
              price6MonthMinor: dto.price6Month, price12MonthMinor: dto.price12Month,
              priceCustomMinor: dto.priceCustom ?? null, features, isActive: dto.isActive ?? true,
              freezeAllowed: dto.freezeAllowed ?? false, joiningFeeMinor: dto.joiningFee ?? 0,
              ptSessionsIncluded: dto.ptSessionsIncluded ?? 0, taxRateBps,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: PLANS_EVENTS.CREATED, gymId, aggregateId: id, actorId: actor.userId,
              actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { code: cleanCode, tier: dto.tier, currency, price1MonthMinor: dto.price1Month, taxRateBps },
              eventPayload: { planId: id, code: cleanCode, tier: dto.tier, currency, price1MonthMinor: dto.price1Month },
            });
            const row = await this.readRepo.findById(gymId, id, session.manager);
            if (!row) throw new PlansMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return mapPlanRowToWire(row);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: PLANS_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Updates an existing membership plan under FOR UPDATE lock with outbox event and audit trail. */
  async updatePlan(
    actor: AuthenticatedActor,
    dto: UpdatePlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<PlanWire>>> {
    if (!PLANS_PATTERNS.UUID.test(dto.id)) throw new PlansInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const currency = dto.currency !== undefined ? assertIsoCurrency(dto.currency) : undefined;
    const taxRateBps = resolveTaxRateBps(dto.taxRateBps, dto.taxRate);
    const cleanCode = dto.code !== undefined ? sanitizeAndAssertPlanCode(dto.code) : undefined;
    const cleanName = dto.name !== undefined ? sanitizeAndAssertPlanName(dto.name) : undefined;
    const cleanFeatures = dto.features !== undefined ? assertNonEmptyPlanFeatures(dto.features) : undefined;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    const normalizedUpdatePayload = {
      ...dto,
      ...(cleanCode !== undefined ? { code: cleanCode } : {}),
      ...(cleanName !== undefined ? { name: cleanName } : {}),
      ...(dto.description !== undefined ? { description: dto.description ? sanitizePlainText(dto.description) : null } : {}),
      ...(currency !== undefined ? { currency } : {}),
      ...(cleanFeatures !== undefined ? { features: cleanFeatures } : {}),
      ...(taxRateBps !== undefined ? { taxRateBps } : {}),
    };
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/admin/plans/updatePlan', idempotencyKey, payload: normalizedUpdatePayload },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, dto.id);
            if (!locked) throw new PlansNotFoundException();
            const patch: QueryDeepPartialEntity<MembershipPlanEntity> = {};
            if (cleanCode !== undefined) patch.code = cleanCode;
            if (cleanName !== undefined) patch.name = cleanName;
            if (dto.description !== undefined) patch.description = dto.description ? sanitizePlainText(dto.description) : null;
            if (dto.tier !== undefined) patch.tier = dto.tier;
            if (currency !== undefined) patch.currency = currency;
            if (dto.price1Month !== undefined) { patch.price1MonthMinor = dto.price1Month; patch.priceMinor = dto.price1Month; }
            if (dto.price3Month !== undefined) patch.price3MonthMinor = dto.price3Month;
            if (dto.price6Month !== undefined) patch.price6MonthMinor = dto.price6Month;
            if (dto.price12Month !== undefined) patch.price12MonthMinor = dto.price12Month;
            if (dto.priceCustom !== undefined) patch.priceCustomMinor = dto.priceCustom;
            if (cleanFeatures !== undefined) patch.features = cleanFeatures;
            if (dto.isActive !== undefined) patch.isActive = dto.isActive;
            if (dto.freezeAllowed !== undefined) patch.freezeAllowed = dto.freezeAllowed;
            if (dto.joiningFee !== undefined) patch.joiningFeeMinor = dto.joiningFee;
            if (dto.ptSessionsIncluded !== undefined) patch.ptSessionsIncluded = dto.ptSessionsIncluded;
            if (taxRateBps !== undefined) patch.taxRateBps = taxRateBps;
            if (dto.durationDays !== undefined) patch.durationDays = dto.durationDays;

            if (Object.keys(patch).length === 0) {
              const unchanged = await this.readRepo.findById(gymId, dto.id, session.manager);
              if (!unchanged) throw new PlansNotFoundException();
              return mapPlanRowToWire(unchanged);
            }
            await this.writeRepo.updatePlan(session.manager, gymId, dto.id, patch);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: PLANS_EVENTS.UPDATED, gymId, aggregateId: dto.id, actorId: actor.userId,
              actorRole: actor.role, correlationId: requestId,
              oldValue: { tier: locked.tier, currency: locked.currency, price1MonthMinor: locked.price1MonthMinor, isActive: locked.isActive },
              newValue: { updatedFields: Object.keys(patch) },
              eventPayload: { planId: dto.id, updatedFields: Object.keys(patch) },
            });
            const row = await this.readRepo.findById(gymId, dto.id, session.manager);
            if (!row) throw new PlansNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return mapPlanRowToWire(row);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: PLANS_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a plan strictly when zero active/pending/frozen subscriptions reference it (`409`). */
  async deletePlan(
    actor: AuthenticatedActor,
    planId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<null>>> {
    if (!PLANS_PATTERNS.UUID.test(planId)) throw new PlansInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'DELETE /api/v1/admin/plans/deletePlan', idempotencyKey, payload: { id: planId } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, planId);
            if (!locked) throw new PlansNotFoundException();
            const inUse = await this.readRepo.countBlockingSubscriptions(session.manager, gymId, planId);
            if (inUse > 0) throw new PlansInUseException();
            const affected = await this.writeRepo.softDeletePlan(session.manager, gymId, planId);
            if (affected === 0) throw new PlansNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: PLANS_EVENTS.DELETED, gymId, aggregateId: planId, actorId: actor.userId,
              actorRole: actor.role, correlationId: requestId,
              oldValue: { code: locked.code, tier: locked.tier, isActive: locked.isActive },
              newValue: { isActive: false, deleted: true },
              eventPayload: { planId, code: locked.code },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: PLANS_MESSAGES.DELETED, data: null, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
