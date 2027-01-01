// RESPONSIBILITY: Atomic orchestrator for store product create, update & soft-delete mutations (Rules 8, 41, 103, 106, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> afterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_STORE_PRODUCTS_EVENTS } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-constants/manager-store-products-catalog-events.constants';
import {
  STORE_PRODUCT_CACHE_CONFIG,
  STORE_PRODUCT_DEFAULT_CURRENCY,
  STORE_PRODUCT_LIMITS,
  STORE_PRODUCT_MESSAGES,
  STORE_PRODUCT_PATTERNS,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-constants/manager-store-products-catalog.constants';
import {
  isPgUniqueViolation,
  isSafeProductImageUrl,
  resolveProductSku,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-domain/manager-store-products-catalog.domain';
import {
  StoreProductDuplicateSkuException,
  StoreProductEmptyUpdateException,
  StoreProductInvalidIdException,
  StoreProductInvalidImageUrlException,
  StoreProductMutationFailedException,
  StoreProductNotFoundException,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-exceptions/manager-store-products-catalog.exceptions';
import {
  toStoreProductDomain,
  toStoreProductWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-mappers/manager-store-products-catalog.mapper';
import { ManagerStoreProductsCatalogReadRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/manager-store-products-catalog-read.repository';
import { ManagerStoreProductsCatalogWriteRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/manager-store-products-catalog-write.repository';

import type {
  CreateStoreProductDto,
  UpdateStoreProductDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-dto/manager-store-products-catalog-write.dto';
import type {
  StoreProductDeleteResultWire,
  StoreProductWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, row locks, unique SKU & outbox events. */
@Injectable()
export class ManagerStoreProductsCatalogOrchestratorService {
  private readonly logger = new Logger(ManagerStoreProductsCatalogOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerStoreProductsCatalogReadRepository,
    private readonly writeRepo: ManagerStoreProductsCatalogWriteRepository,
  ) {}

  private async invalidateListCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const verKey = this.redisCache.buildKey(
      STORE_PRODUCT_CACHE_CONFIG.NAMESPACE,
      scope,
      STORE_PRODUCT_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), STORE_PRODUCT_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof StoreProductInvalidIdException ||
      error instanceof StoreProductEmptyUpdateException ||
      error instanceof StoreProductInvalidImageUrlException ||
      error instanceof StoreProductNotFoundException ||
      error instanceof StoreProductDuplicateSkuException
    ) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new StoreProductDuplicateSkuException();
    this.logger.error(
      `Store product ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new StoreProductMutationFailedException();
  }

  /** Creates a new branch-scoped store product SKU (maps PG 23505 SKU collision to 409). */
  async createProduct(
    actor: AuthenticatedActor,
    dto: CreateStoreProductDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<StoreProductWire>>> {
    if (!isSafeProductImageUrl(dto.imageUrl)) throw new StoreProductInvalidImageUrlException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const sku = resolveProductSku(dto.sku);
    const currency = dto.currency ?? STORE_PRODUCT_DEFAULT_CURRENCY;

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/store/products', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const id = await this.writeRepo.insertProduct(session.manager, {
              gymId, branchId, sku, name: dto.name, category: dto.category,
              priceMinor: dto.price, currency, stockQty: dto.stock ?? 0,
              isActive: dto.isActive ?? true, description: dto.description ?? null,
              imageUrl: dto.imageUrl ?? null, unit: dto.unit ?? null,
              barcode: dto.barcode ?? null, costPriceMinor: dto.costPrice ?? null,
              reorderThreshold: dto.reorderThreshold ?? STORE_PRODUCT_LIMITS.DEFAULT_REORDER_THRESHOLD,
              createdById: actor.userId, updatedById: actor.userId,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_STORE_PRODUCTS_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { sku, category: dto.category, priceMinor: dto.price, stockQty: dto.stock ?? 0, currency },
              eventPayload: { productId: id, sku, priceMinor: dto.price, stockQty: dto.stock ?? 0, currency },
            });
            const created = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!created) throw new StoreProductMutationFailedException();
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
            return toStoreProductWire(toStoreProductDomain(created));
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: STORE_PRODUCT_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Partially updates a product row with pessimistic lock and SKU uniqueness protection. */
  async updateProduct(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateStoreProductDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<StoreProductWire>>> {
    if (!STORE_PRODUCT_PATTERNS.UUID.test(id)) throw new StoreProductInvalidIdException();
    if (!isSafeProductImageUrl(dto.imageUrl)) throw new StoreProductInvalidImageUrlException();
    if (
      dto.name === undefined &&
      dto.category === undefined &&
      dto.price === undefined &&
      dto.stock === undefined &&
      dto.currency === undefined &&
      dto.sku === undefined &&
      dto.description === undefined &&
      dto.imageUrl === undefined &&
      dto.isActive === undefined &&
      dto.unit === undefined &&
      dto.barcode === undefined &&
      dto.costPrice === undefined &&
      dto.reorderThreshold === undefined
    ) {
      throw new StoreProductEmptyUpdateException();
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/store/products/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new StoreProductNotFoundException();
            const normalizedSku = dto.sku !== undefined ? resolveProductSku(dto.sku) : undefined;
            const patch = {
              ...(dto.name !== undefined && dto.name !== locked.name ? { name: dto.name } : {}),
              ...(dto.category !== undefined && dto.category !== locked.category ? { category: dto.category } : {}),
              ...(dto.price !== undefined && dto.price !== locked.priceMinor ? { priceMinor: dto.price } : {}),
              ...(dto.stock !== undefined && dto.stock !== locked.stockQty ? { stockQty: dto.stock } : {}),
              ...(dto.currency !== undefined && dto.currency !== locked.currency ? { currency: dto.currency } : {}),
              ...(normalizedSku !== undefined && normalizedSku !== locked.sku ? { sku: normalizedSku } : {}),
              ...(dto.description !== undefined && dto.description !== locked.description ? { description: dto.description } : {}),
              ...(dto.imageUrl !== undefined && dto.imageUrl !== locked.imageUrl ? { imageUrl: dto.imageUrl } : {}),
              ...(dto.isActive !== undefined && dto.isActive !== locked.isActive ? { isActive: dto.isActive } : {}),
              ...(dto.unit !== undefined && dto.unit !== locked.unit ? { unit: dto.unit } : {}),
              ...(dto.barcode !== undefined && dto.barcode !== locked.barcode ? { barcode: dto.barcode } : {}),
              ...(dto.costPrice !== undefined && dto.costPrice !== locked.costPriceMinor ? { costPriceMinor: dto.costPrice } : {}),
              ...(dto.reorderThreshold !== undefined && dto.reorderThreshold !== locked.reorderThreshold ? { reorderThreshold: dto.reorderThreshold } : {}),
            };
            if (Object.keys(patch).length > 0) {
              const affected = await this.writeRepo.updateProductById(session.manager, gymId, branchId, id, {
                ...patch,
                updatedById: actor.userId,
              });
              if (affected === 0) throw new StoreProductNotFoundException();
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_STORE_PRODUCTS_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { priceMinor: locked.priceMinor, stockQty: locked.stockQty, isActive: locked.isActive },
                newValue: { priceMinor: dto.price ?? locked.priceMinor, stockQty: dto.stock ?? locked.stockQty, isActive: dto.isActive ?? locked.isActive },
                eventPayload: { productId: id, priceMinor: dto.price ?? locked.priceMinor, stockQty: dto.stock ?? locked.stockQty, isActive: dto.isActive ?? locked.isActive },
              });
              session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
            }
            const updated = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!updated) throw new StoreProductNotFoundException();
            return toStoreProductWire(toStoreProductDomain(updated));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: STORE_PRODUCT_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a store product strictly scoped to caller branch (Rule 29). */
  async deleteProduct(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<StoreProductDeleteResultWire>>> {
    if (!STORE_PRODUCT_PATTERNS.UUID.test(id)) throw new StoreProductInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/store/products/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new StoreProductNotFoundException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id, actor.userId);
            if (affected === 0) throw new StoreProductNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_STORE_PRODUCTS_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { sku: locked.sku, name: locked.name },
              newValue: { deleted: true },
              eventPayload: { productId: id, sku: locked.sku },
            });
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: STORE_PRODUCT_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
