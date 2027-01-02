// RESPONSIBILITY: Atomic orchestrator for default payment method switch and soft-delete with Rule 103 idempotency, deadlock-free lock ordering, outbox events, and afterCommit cache invalidation.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(FOR UPDATE + audit + outbox) -> onAfterCommit cache del.

import { BadRequestException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import {
  IdempotencyService,
  type IdempotencyResult,
} from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PAYMENT_METHODS_CACHE_CONFIG,
  PAYMENT_METHODS_EVENTS,
  PAYMENT_METHODS_MESSAGES,
  PAYMENT_METHODS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';
import {
  isPgUniqueViolation,
  maskPaymentUpiIdentifier,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-domain/admin-billing-subscription-payment-methods.domain';
import {
  PaymentMethodsCannotRemoveDefaultException,
  PaymentMethodsDefaultConflictException,
  PaymentMethodsInvalidIdException,
  PaymentMethodsMutationFailedException,
  PaymentMethodsNotFoundException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-exceptions/admin-billing-subscription-payment-methods.exceptions';
import { mapPaymentMethodRowToWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-mappers/admin-billing-subscription-payment-methods.mapper';
import { AdminBillingSubscriptionPaymentMethodsWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/admin-billing-subscription-payment-methods-write.repository';
import { TenantPaymentMethodType } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/tenant-payment-method.entity';

import type { AddPaymentMethodDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-dto/admin-billing-subscription-payment-methods-write.dto';
import type { PaymentMethodWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow coordinator strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminBillingSubscriptionPaymentMethodsOrchestratorService {
  private readonly logger = new Logger(
    AdminBillingSubscriptionPaymentMethodsOrchestratorService.name,
  );

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: AdminBillingSubscriptionPaymentMethodsWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async invalidateCache(gymId: string): Promise<void> {
    const listKey = this.redisCache.buildKey(
      PAYMENT_METHODS_CACHE_CONFIG.NAMESPACE,
      gymId,
      PAYMENT_METHODS_CACHE_CONFIG.LIST_PREFIX,
    );
    await this.redisCache.delMany([listKey]);
  }

  private rethrowKnownOrFail(
    error: unknown,
    op: string,
    gymId: string,
    requestId: string,
  ): never {
    if (
      error instanceof BadRequestException ||
      error instanceof PaymentMethodsInvalidIdException ||
      error instanceof PaymentMethodsNotFoundException ||
      error instanceof PaymentMethodsCannotRemoveDefaultException ||
      error instanceof PaymentMethodsDefaultConflictException
    ) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new PaymentMethodsDefaultConflictException();
    this.logger.error(
      `Payment methods ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new PaymentMethodsMutationFailedException();
  }

  /** Adds a tokenized payment method for caller gymId (auto-promotes first active method to default). */
  async addPaymentMethod(
    actor: AuthenticatedActor,
    dto: AddPaymentMethodDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<PaymentMethodWire>>> {
    if (dto.methodType === TenantPaymentMethodType.CARD && (!dto.last4 || !dto.brand)) {
      throw new BadRequestException({
        message: 'Card payment method requires brand and last 4 digits.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'PAYMENT_METHODS.CARD.INCOMPLETE',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    if (dto.methodType === TenantPaymentMethodType.UPI && !dto.upiId) {
      throw new BadRequestException({
        message: 'UPI payment method requires a valid UPI ID.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'PAYMENT_METHODS.UPI.INCOMPLETE',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    if (dto.methodType === TenantPaymentMethodType.NETBANKING && !dto.bankName) {
      throw new BadRequestException({
        message: 'Netbanking payment method requires a bank name.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'PAYMENT_METHODS.NETBANKING.INCOMPLETE',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }

    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const maskedUpi = dto.methodType === TenantPaymentMethodType.UPI ? (maskPaymentUpiIdentifier(dto.upiId) ?? null) : null;

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST /api/v1/admin/subscriptions/addPaymentMethod',
        idempotencyKey,
        payload: {
          methodType: dto.methodType,
          brand: dto.brand ?? null,
          last4: dto.last4 ?? null,
          upiIdMasked: maskedUpi,
          bankName: dto.bankName ?? null,
          isDefault: Boolean(dto.isDefault),
        },
      },
      async () => {
        try {
          const created = await this.unitOfWork.execute(ds, async (session) => {
            const lockedRows = await this.writeRepo.lockAllActiveByGym(session.manager, gymId);
            const promoteDefault = Boolean(dto.isDefault) || lockedRows.length === 0;
            if (promoteDefault && lockedRows.some((r) => r.isDefault)) {
              await this.writeRepo.clearDefaultFlags(session.manager, gymId);
            }
            const saved = await this.writeRepo.insertPaymentMethod(session.manager, {
              gymId,
              provider: (dto.provider ?? 'RAZORPAY').toUpperCase(),
              gatewayTokenId: dto.gatewayTokenId ?? `tok_${generateUuidV4().replace(/-/g, '')}`,
              methodType: dto.methodType,
              brand: dto.methodType === TenantPaymentMethodType.CARD ? (dto.brand ?? null) : null,
              last4: dto.methodType === TenantPaymentMethodType.CARD ? (dto.last4 ?? null) : null,
              upiIdMasked: maskedUpi,
              bankName: dto.methodType === TenantPaymentMethodType.NETBANKING ? (dto.bankName ?? null) : null,
              expiryMonth: dto.methodType === TenantPaymentMethodType.CARD ? (dto.expiryMonth ?? null) : null,
              expiryYear: dto.methodType === TenantPaymentMethodType.CARD ? (dto.expiryYear ?? null) : null,
              isDefault: promoteDefault,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: PAYMENT_METHODS_EVENTS.ADDED,
              gymId,
              aggregateId: saved.id,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              oldValue: null,
              newValue: { methodType: saved.methodType, isDefault: saved.isDefault, last4: saved.last4 },
              eventPayload: { paymentMethodId: saved.id, methodType: saved.methodType, isDefault: saved.isDefault },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return saved;
          });
          return {
            statusCode: HttpStatus.CREATED,
            body: {
              success: true,
              message: PAYMENT_METHODS_MESSAGES.ADDED,
              data: mapPaymentMethodRowToWire({
                id: created.id,
                method_type: created.methodType,
                brand: created.brand,
                last4: created.last4,
                upi_id_masked: created.upiIdMasked,
                bank_name: created.bankName,
                expiry_month: created.expiryMonth,
                expiry_year: created.expiryYear,
                is_default: created.isDefault,
              }),
              requestId,
            },
          };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'add', gymId, requestId);
        }
      },
    );
  }

  /** Atomically switches default payment method for caller gymId (`data: null`, naturally idempotent on already-default). */
  async setDefaultPaymentMethod(
    actor: AuthenticatedActor,
    paymentMethodId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<null>>> {
    if (!PAYMENT_METHODS_PATTERNS.UUID.test(paymentMethodId)) {
      throw new PaymentMethodsInvalidIdException();
    }
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST /api/v1/admin/subscriptions/setDefaultPaymentMethod',
        idempotencyKey,
        payload: { id: paymentMethodId },
      },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const lockedRows = await this.writeRepo.lockAllActiveByGym(session.manager, gymId);
            const target = lockedRows.find((r) => r.id === paymentMethodId);
            if (!target) throw new PaymentMethodsNotFoundException();
            if (target.isDefault) return;

            const previousDefaultId = lockedRows.find((r) => r.isDefault)?.id ?? null;
            await this.writeRepo.clearDefaultFlags(session.manager, gymId);
            const affected = await this.writeRepo.markAsDefault(
              session.manager,
              gymId,
              paymentMethodId,
            );
            if (affected === 0) throw new PaymentMethodsNotFoundException();

            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: PAYMENT_METHODS_EVENTS.DEFAULT_SET,
              gymId,
              aggregateId: paymentMethodId,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              oldValue: { previousDefaultId },
              newValue: { defaultId: paymentMethodId, methodType: target.methodType },
              eventPayload: { paymentMethodId, methodType: target.methodType },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
          });
          return {
            statusCode: HttpStatus.OK,
            body: {
              success: true,
              message: PAYMENT_METHODS_MESSAGES.DEFAULT_UPDATED,
              data: null,
              requestId,
            },
          };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'setDefault', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a non-default payment method (`409` if default; preserves audit trail). */
  async removePaymentMethod(
    actor: AuthenticatedActor,
    paymentMethodId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<null>>> {
    if (!PAYMENT_METHODS_PATTERNS.UUID.test(paymentMethodId)) {
      throw new PaymentMethodsInvalidIdException();
    }
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'DELETE /api/v1/admin/subscriptions/removePaymentMethod',
        idempotencyKey,
        payload: { id: paymentMethodId },
      },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const lockedRows = await this.writeRepo.lockAllActiveByGym(session.manager, gymId);
            const target = lockedRows.find((r) => r.id === paymentMethodId);
            if (!target) throw new PaymentMethodsNotFoundException();
            if (target.isDefault) throw new PaymentMethodsCannotRemoveDefaultException();

            const affected = await this.writeRepo.softDeleteNonDefault(
              session.manager,
              gymId,
              paymentMethodId,
            );
            if (affected === 0) throw new PaymentMethodsCannotRemoveDefaultException();

            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: PAYMENT_METHODS_EVENTS.REMOVED,
              gymId,
              aggregateId: paymentMethodId,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              oldValue: { methodType: target.methodType, isDefault: false },
              newValue: { deleted: true },
              eventPayload: { paymentMethodId, methodType: target.methodType },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
          });
          return {
            statusCode: HttpStatus.OK,
            body: {
              success: true,
              message: PAYMENT_METHODS_MESSAGES.REMOVED,
              data: null,
              requestId,
            },
          };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'remove', gymId, requestId);
        }
      },
    );
  }
}
