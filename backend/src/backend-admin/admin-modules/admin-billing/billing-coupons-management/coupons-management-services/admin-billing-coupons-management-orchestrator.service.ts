// RESPONSIBILITY: Atomic orchestrator for coupon create, update, toggle, and soft-delete with Rule 103 idempotency, expired-edit 409, outbox events, and afterCommit cache bump.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(FOR UPDATE + audit + outbox) -> onAfterCommit cache bump.

import { ConflictException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  COUPONS_CACHE_CONFIG,
  COUPONS_EVENTS,
  COUPONS_LIMITS,
  COUPONS_MESSAGES,
  COUPONS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import {
  assertIsoCurrency,
  assertValidDateRange,
  computeCouponDateBounds,
  isPgUniqueViolation,
  normalizeAssignedBranches,
  sanitizeAndAssertCouponCode,
  sanitizeAndAssertCouponDescription,
  splitCouponDiscount,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-domain/admin-billing-coupons-management.domain';
import {
  CouponsBranchNotFoundException,
  CouponsDuplicateCodeException,
  CouponsExpiredException,
  CouponsInvalidBranchScopeException,
  CouponsInvalidCodeException,
  CouponsInvalidCurrencyException,
  CouponsInvalidDateRangeException,
  CouponsInvalidDescriptionException,
  CouponsInvalidDiscountException,
  CouponsInvalidIdException,
  CouponsInvalidUsageLimitException,
  CouponsMutationFailedException,
  CouponsNotFoundException,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-exceptions/admin-billing-coupons-management.exceptions';
import { mapCouponRowToWire } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-mappers/admin-billing-coupons-management.mapper';
import { AdminBillingCouponsManagementReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/admin-billing-coupons-management-read.repository';
import { AdminBillingCouponsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/admin-billing-coupons-management-write.repository';
import {
  CouponDiscountType,
  CouponStatus,
  type CouponEntity,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';

import type {
  CreateCouponDto,
  UpdateCouponDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-dto/admin-billing-coupons-management-write.dto';
import type { CouponWire } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow coordinator strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminBillingCouponsManagementOrchestratorService {
  private readonly logger = new Logger(AdminBillingCouponsManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminBillingCouponsManagementReadRepository,
    private readonly writeRepo: AdminBillingCouponsManagementWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async invalidateCache(gymId: string): Promise<void> {
    const kpiKey = this.redisCache.buildKey(COUPONS_CACHE_CONFIG.NAMESPACE, gymId, COUPONS_CACHE_CONFIG.KPI_PREFIX);
    const verKey = this.redisCache.buildKey(COUPONS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.delMany([kpiKey]);
    await this.redisCache.set(verKey, generateUuidV4(), COUPONS_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof CouponsInvalidIdException || error instanceof CouponsInvalidDateRangeException ||
      error instanceof CouponsInvalidDiscountException || error instanceof CouponsInvalidBranchScopeException ||
      error instanceof CouponsInvalidUsageLimitException || error instanceof CouponsInvalidCurrencyException ||
      error instanceof CouponsInvalidCodeException || error instanceof CouponsInvalidDescriptionException ||
      error instanceof CouponsNotFoundException || error instanceof CouponsBranchNotFoundException ||
      error instanceof CouponsDuplicateCodeException || error instanceof CouponsExpiredException ||
      error instanceof ConflictException
    ) { throw error; }
    if (isPgUniqueViolation(error)) throw new CouponsDuplicateCodeException();
    this.logger.error(`Coupons ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new CouponsMutationFailedException();
  }

  /** Creates a coupon atomically with branch validation, outbox event, and audit row. */
  async createCoupon(actor: AuthenticatedActor, dto: CreateCouponDto, idempotencyKey: string | undefined): Promise<IdempotencyResult<ApiBody<CouponWire>>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const code = sanitizeAndAssertCouponCode(dto.code);
    const description = sanitizeAndAssertCouponDescription(dto.description);
    const currency = assertIsoCurrency(dto.currency ?? COUPONS_LIMITS.DEFAULT_CURRENCY);
    const { validFrom, validUntil } = assertValidDateRange(dto.validFrom, dto.validUntil);
    const branches = normalizeAssignedBranches(dto.assignedGyms);
    const { discountValueMinor, discountPercent } = splitCouponDiscount(dto.type, dto.value);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/admin/coupons', idempotencyKey, payload: { ...dto, code, description, currency, assignedGyms: [...branches].sort() } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            if (!branches.includes(COUPONS_LIMITS.ALL_SENTINEL)) {
              const refs = await this.readRepo.findBranchRefs(gymId, branches, session.manager);
              if (refs.length !== branches.length) throw new CouponsBranchNotFoundException();
            }
            const tz = await this.readRepo.getTenantTimezone(gymId, session.manager);
            const { today } = computeCouponDateBounds(new Date(), tz);
            const id = await this.writeRepo.insertCoupon(session.manager, {
              gymId, branchId: branches.includes(COUPONS_LIMITS.ALL_SENTINEL) ? null : branches[0] ?? null,
              code, description, discountType: dto.type, discountValueMinor, discountPercent,
              minOrderAmountMinor: dto.minOrderAmount, maxDiscountMinor: dto.maxDiscount, currency,
              assignedBranchIds: branches, validFromDate: validFrom, validUntilDate: validUntil,
              maxUses: dto.usageLimit, usedCount: 0, status: CouponStatus.ACTIVE,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: COUPONS_EVENTS.CREATED, gymId, aggregateId: id, actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { code, type: dto.type, currency, validFrom, validUntil, assignedBranches: branches },
              eventPayload: { couponId: id, code, type: dto.type, currency },
            });
            const row = await this.readRepo.findById(gymId, id, session.manager);
            if (!row) throw new CouponsMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return mapCouponRowToWire(row, today);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: COUPONS_MESSAGES.CREATED, data, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'create', gymId, requestId); }
      },
    );
  }

  /** Updates a non-expired coupon without altering lifecycle status (`409` if expired). */
  async updateCoupon(actor: AuthenticatedActor, couponId: string, dto: UpdateCouponDto, idempotencyKey: string | undefined): Promise<IdempotencyResult<ApiBody<CouponWire>>> {
    if (!COUPONS_PATTERNS.UUID.test(couponId)) throw new CouponsInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const cleanCode = dto.code !== undefined ? sanitizeAndAssertCouponCode(dto.code) : undefined;
    const cleanDescription = dto.description !== undefined ? sanitizeAndAssertCouponDescription(dto.description) : undefined;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    const normalizedUpdatePayload = {
      ...dto,
      ...(cleanCode !== undefined ? { code: cleanCode } : {}),
      ...(cleanDescription !== undefined ? { description: cleanDescription } : {}),
      ...(dto.currency !== undefined ? { currency: dto.currency.trim().toUpperCase() } : {}),
      ...(dto.assignedGyms !== undefined ? { assignedGyms: Array.from(new Set(dto.assignedGyms.map((v) => v.trim()).filter(Boolean))).sort() } : {}),
    };
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/admin/coupons/${couponId}`, idempotencyKey, payload: normalizedUpdatePayload },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, couponId);
            if (!locked) throw new CouponsNotFoundException();
            const tz = await this.readRepo.getTenantTimezone(gymId, session.manager);
            const { today } = computeCouponDateBounds(new Date(), tz);
            if (locked.status === CouponStatus.EXPIRED || locked.validUntilDate < today) throw new CouponsExpiredException();

            const patch: QueryDeepPartialEntity<CouponEntity> = {};
            if (locked.usedCount > 0) {
              const codeChanged = cleanCode !== undefined && cleanCode !== locked.code;
              const curChanged = dto.currency !== undefined && assertIsoCurrency(dto.currency) !== locked.currency;
              const typeChanged = dto.type !== undefined && dto.type !== locked.discountType;
              const curVal =
                locked.discountType === CouponDiscountType.PERCENT
                  ? Number(locked.discountPercent)
                  : Number(locked.discountValueMinor);
              const valChanged = dto.value !== undefined && Number(dto.value) !== curVal;
              if (codeChanged || curChanged || typeChanged || valChanged) {
                throw new ConflictException({
                  message: 'Code, discount type, discount value, and currency cannot be modified after a coupon has been redeemed.',
                  error: 'CONFLICT',
                  errorCode: 'COUPONS.COUPON.REDEEMED_IMMUTABLE',
                  statusCode: HttpStatus.CONFLICT,
                });
              }
            }
            if (cleanCode !== undefined) patch.code = cleanCode;
            if (cleanDescription !== undefined) patch.description = cleanDescription;
            if (dto.currency !== undefined) patch.currency = assertIsoCurrency(dto.currency);
            if (dto.minOrderAmount !== undefined) patch.minOrderAmountMinor = dto.minOrderAmount;
            if (dto.maxDiscount !== undefined) patch.maxDiscountMinor = dto.maxDiscount;
            if (dto.usageLimit !== undefined) {
              if (dto.usageLimit < locked.usedCount) throw new CouponsInvalidUsageLimitException();
              patch.maxUses = dto.usageLimit;
            }
            if (dto.type !== undefined || dto.value !== undefined) {
              const effType = dto.type ?? locked.discountType;
              const effVal = dto.value ?? (effType === CouponDiscountType.PERCENT ? locked.discountPercent : locked.discountValueMinor);
              const split = splitCouponDiscount(effType, effVal);
              patch.discountType = effType; patch.discountValueMinor = split.discountValueMinor; patch.discountPercent = split.discountPercent;
            }
            if (dto.validFrom !== undefined || dto.validUntil !== undefined) {
              const range = assertValidDateRange(dto.validFrom ?? locked.validFromDate, dto.validUntil ?? locked.validUntilDate);
              patch.validFromDate = range.validFrom; patch.validUntilDate = range.validUntil;
            }
            if (dto.assignedGyms !== undefined) {
              const branches = normalizeAssignedBranches(dto.assignedGyms);
              if (!branches.includes(COUPONS_LIMITS.ALL_SENTINEL)) {
                const refs = await this.readRepo.findBranchRefs(gymId, branches, session.manager);
                if (refs.length !== branches.length) throw new CouponsBranchNotFoundException();
              }
              patch.assignedBranchIds = branches;
              patch.branchId = branches.includes(COUPONS_LIMITS.ALL_SENTINEL) ? null : branches[0] ?? null;
            }
            if (Object.keys(patch).length === 0) {
              const unchanged = await this.readRepo.findById(gymId, couponId, session.manager);
              if (!unchanged) throw new CouponsNotFoundException();
              return mapCouponRowToWire(unchanged, today);
            }
            await this.writeRepo.updateCoupon(session.manager, gymId, couponId, patch);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: COUPONS_EVENTS.UPDATED, gymId, aggregateId: couponId, actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { code: locked.code, status: locked.status }, newValue: { updatedFields: Object.keys(patch) },
              eventPayload: { couponId, updatedFields: Object.keys(patch) },
            });
            const row = await this.readRepo.findById(gymId, couponId, session.manager);
            if (!row) throw new CouponsNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return mapCouponRowToWire(row, today);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: COUPONS_MESSAGES.UPDATED, data, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'update', gymId, requestId); }
      },
    );
  }

  /** Toggles ACTIVE <-> DISABLED under row lock (`409` if expired). */
  async toggleCoupon(actor: AuthenticatedActor, couponId: string, idempotencyKey: string | undefined): Promise<IdempotencyResult<ApiBody<CouponWire>>> {
    if (!COUPONS_PATTERNS.UUID.test(couponId)) throw new CouponsInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/admin/coupons/${couponId}/toggle`, idempotencyKey, payload: { id: couponId } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, couponId);
            if (!locked) throw new CouponsNotFoundException();
            const tz = await this.readRepo.getTenantTimezone(gymId, session.manager);
            const { today } = computeCouponDateBounds(new Date(), tz);
            if (locked.status === CouponStatus.EXPIRED || locked.validUntilDate < today) throw new CouponsExpiredException();
            const nextStatus = locked.status === CouponStatus.ACTIVE ? CouponStatus.DISABLED : CouponStatus.ACTIVE;
            if (nextStatus === CouponStatus.ACTIVE && locked.maxUses !== null && locked.maxUses > 0 && locked.usedCount >= locked.maxUses) {
              throw new ConflictException({
                message: 'Depleted coupon cannot be reactivated.',
                error: 'CONFLICT',
                errorCode: 'COUPONS.COUPON.DEPLETED',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            await this.writeRepo.updateCoupon(session.manager, gymId, couponId, { status: nextStatus });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: COUPONS_EVENTS.TOGGLED, gymId, aggregateId: couponId, actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status }, newValue: { status: nextStatus },
              eventPayload: { couponId, status: nextStatus },
            });
            const row = await this.readRepo.findById(gymId, couponId, session.manager);
            if (!row) throw new CouponsNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return mapCouponRowToWire(row, today);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: COUPONS_MESSAGES.TOGGLED, data, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'toggle', gymId, requestId); }
      },
    );
  }

  /** Soft-deletes a coupon preserving immutable coupon_redemptions ledger rows (`data: null`). */
  async deleteCoupon(actor: AuthenticatedActor, couponId: string, idempotencyKey: string | undefined): Promise<IdempotencyResult<ApiBody<null>>> {
    if (!COUPONS_PATTERNS.UUID.test(couponId)) throw new CouponsInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `DELETE /api/v1/admin/coupons/${couponId}`, idempotencyKey, payload: { id: couponId } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, couponId);
            if (!locked) throw new CouponsNotFoundException();
            if ((await this.writeRepo.softDeleteCoupon(session.manager, gymId, couponId)) === 0) throw new CouponsNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: COUPONS_EVENTS.DELETED, gymId, aggregateId: couponId, actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { code: locked.code, status: locked.status }, newValue: { deleted: true },
              eventPayload: { couponId, code: locked.code },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: COUPONS_MESSAGES.DELETED, data: null, requestId } };
        } catch (error) { this.rethrowKnownOrFail(error, 'delete', gymId, requestId); }
      },
    );
  }
}
