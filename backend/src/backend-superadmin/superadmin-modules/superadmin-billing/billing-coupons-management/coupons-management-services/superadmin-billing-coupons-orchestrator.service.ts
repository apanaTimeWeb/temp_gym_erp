// RESPONSIBILITY: Orchestrates idempotent coupon mutations via UnitOfWork and IdempotencyService (Rules 8A.1, 103, 122).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> WriteRepository -> Mapper.

import { HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  COUPON_LIMITS,
  SUPERADMIN_COUPONS_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';
import {
  isRealIsoCalendarDate,
  toDbDiscountType,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-domain/superadmin-billing-coupons-management.domain';
import { SuperadminCouponInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-exceptions/superadmin-billing-coupons-management.exceptions';
import { SuperadminBillingCouponsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-mappers/superadmin-billing-coupons-management.mapper';
import { SuperadminBillingCouponsLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-lifecycle.repository';
import { SuperadminBillingCouponsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-write.repository';

import type {
  SuperadminCouponCreateDto,
  SuperadminCouponUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-mutation.dto';
import type { SuperadminCouponStatusDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-status.dto';
import type {
  CouponCommandResult,
  CouponWireItem,
  RawPlatformCouponRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';
import type { DataSource, EntityManager } from 'typeorm';

type StoredWireResponse<T> = Record<string, unknown> & {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

interface IdemContext {
  actorId: string;
  endpoint: string;
  idempotencyKey: string | undefined;
  payload: Record<string, unknown>;
}

function parseExpiryEndOfDay(dateStr: string): Date {
  if (!isRealIsoCalendarDate(dateStr)) {
    throw new SuperadminCouponInvalidPayloadException('expiryDate must be a valid calendar date.');
  }
  return new Date(`${dateStr}T23:59:59.999Z`);
}

/** Command orchestrator owning idempotent SaaS coupon CRUD, status toggle, and restore. */
@Injectable()
export class SuperadminBillingCouponsOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly writeRepo: SuperadminBillingCouponsWriteRepository,
    private readonly lifecycleRepo: SuperadminBillingCouponsLifecycleRepository,
  ) {}

  /** Creates a new coupon idempotently (auto-generates code when blank). */
  async createCoupon(
    actorId: string,
    dto: SuperadminCouponCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<CouponCommandResult<CouponWireItem>> {
    if (dto.discountType === 'PERCENTAGE' && dto.discountValue > 100) {
      throw new SuperadminCouponInvalidPayloadException('Percentage discount cannot exceed 100.');
    }
    const validUntil = parseExpiryEndOfDay(dto.expiryDate);
    const todayStart = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
    if (validUntil < todayStart) {
      throw new SuperadminCouponInvalidPayloadException('expiryDate must not be in the past.');
    }
    const generated = `COUPON-${generateUuidV4().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
    const code = dto.code ?? generated;
    const currency = dto.currency ?? COUPON_LIMITS.DEFAULT_CURRENCY;
    const dbType = toDbDiscountType(dto.discountType);

    return this.runIdempotent<CouponWireItem>(
      {
        actorId,
        endpoint: 'POST /api/v1/superadmin/saas-billing/coupons',
        idempotencyKey,
        payload: {
          code: dto.code ?? null,
          discountType: dto.discountType,
          discountValue: dto.discountValue,
          maxUses: dto.maxUses,
          expiryDate: dto.expiryDate,
          currency,
        },
      },
      async (manager, requestId, ipAddress) => {
        const row = await this.writeRepo.create(manager, {
          code,
          dbDiscountType: dbType,
          discountValueMinor: dbType === 'FLAT' ? dto.discountValue : 0,
          discountPercent: dbType === 'PERCENT' ? dto.discountValue : 0,
          currency,
          validUntil,
          maxUses: dto.maxUses,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return this.wrap(HttpStatus.CREATED, SUPERADMIN_COUPONS_MESSAGES.CREATED, row, requestId);
      },
    );
  }

  /** Partially updates an active coupon while enforcing maxUses >= usedCount and non-empty body. */
  async updateCoupon(
    actorId: string,
    id: string,
    dto: SuperadminCouponUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<CouponCommandResult<CouponWireItem>> {
    if (
      dto.code === undefined &&
      dto.discountType === undefined &&
      dto.discountValue === undefined &&
      dto.maxUses === undefined &&
      dto.expiryDate === undefined &&
      dto.currency === undefined
    ) {
      throw new SuperadminCouponInvalidPayloadException(
        'At least one coupon field must be provided.',
      );
    }
    const validUntil =
      dto.expiryDate !== undefined ? parseExpiryEndOfDay(dto.expiryDate) : undefined;
    const dbType = dto.discountType !== undefined ? toDbDiscountType(dto.discountType) : undefined;

    return this.runIdempotent<CouponWireItem>(
      {
        actorId,
        endpoint: `PATCH /api/v1/superadmin/saas-billing/coupons/${id}`,
        idempotencyKey,
        payload: { id, ...dto },
      },
      async (manager, requestId, ipAddress) => {
        const row = await this.writeRepo.update(manager, {
          id,
          code: dto.code,
          dbDiscountType: dbType,
          discountValueMinor:
            dto.discountValue !== undefined && dbType !== 'PERCENT' ? dto.discountValue : undefined,
          discountPercent:
            dto.discountValue !== undefined && dbType !== 'FLAT' ? dto.discountValue : undefined,
          currency: dto.currency,
          validUntil,
          maxUses: dto.maxUses,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return this.wrap(HttpStatus.OK, SUPERADMIN_COUPONS_MESSAGES.UPDATED, row, requestId);
      },
    );
  }

  /** Toggles coupon status strictly between ACTIVE and INACTIVE (DB DISABLED). */
  async updateStatus(
    actorId: string,
    id: string,
    dto: SuperadminCouponStatusDto,
    idempotencyKey: string | undefined,
  ): Promise<CouponCommandResult<CouponWireItem>> {
    const dbStatus = dto.status === 'INACTIVE' ? 'DISABLED' : 'ACTIVE';
    return this.runIdempotent<CouponWireItem>(
      {
        actorId,
        endpoint: `PATCH /api/v1/superadmin/saas-billing/coupons/${id}/status`,
        idempotencyKey,
        payload: { id, status: dto.status },
      },
      async (manager, requestId, ipAddress) => {
        const row = await this.lifecycleRepo.updateStatus(manager, {
          id,
          dbStatus,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return this.wrap(HttpStatus.OK, SUPERADMIN_COUPONS_MESSAGES.STATUS_UPDATED, row, requestId);
      },
    );
  }

  /** Soft-deletes a coupon idempotently returning data: null. */
  async deleteCoupon(
    actorId: string,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<CouponCommandResult<null>> {
    return this.runIdempotent<null>(
      {
        actorId,
        endpoint: `DELETE /api/v1/superadmin/saas-billing/coupons/${id}`,
        idempotencyKey,
        payload: { id, action: 'delete' },
      },
      async (manager, requestId, ipAddress) => {
        await this.lifecycleRepo.softDelete(manager, {
          id,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: SUPERADMIN_COUPONS_MESSAGES.DELETED,
            data: null,
            requestId,
          },
        };
      },
    );
  }

  /** Restores a soft-deleted coupon idempotently. */
  async restoreCoupon(
    actorId: string,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<CouponCommandResult<CouponWireItem>> {
    return this.runIdempotent<CouponWireItem>(
      {
        actorId,
        endpoint: `POST /api/v1/superadmin/saas-billing/coupons/${id}/restore`,
        idempotencyKey,
        payload: { id, action: 'restore' },
      },
      async (manager, requestId, ipAddress) => {
        const row = await this.lifecycleRepo.restore(manager, {
          id,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return this.wrap(HttpStatus.OK, SUPERADMIN_COUPONS_MESSAGES.RESTORED, row, requestId);
      },
    );
  }

  private async runIdempotent<T>(
    ctx: IdemContext,
    work: (
      manager: EntityManager,
      requestId: string,
      ipAddress: string | null,
    ) => Promise<{ statusCode: number; body: StoredWireResponse<T> }>,
  ): Promise<CouponCommandResult<T>> {
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const dataSource: DataSource = await this.masterDb.getDataSource();
    return this.idempotency.executeOnce<StoredWireResponse<T>>(
      {
        dataSource,
        actorId: ctx.actorId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: ctx.endpoint,
        idempotencyKey: ctx.idempotencyKey,
        payload: ctx.payload,
      },
      () =>
        this.unitOfWork.execute(dataSource, (session) =>
          work(session.manager, requestId, ipAddress),
        ),
    );
  }

  private wrap(
    statusCode: number,
    message: string,
    row: RawPlatformCouponRow,
    requestId: string,
  ): { statusCode: number; body: StoredWireResponse<CouponWireItem> } {
    const data = SuperadminBillingCouponsMapper.toWire(
      SuperadminBillingCouponsMapper.toDomain(row),
    );
    return { statusCode, body: { success: true, message, data, requestId } };
  }
}
