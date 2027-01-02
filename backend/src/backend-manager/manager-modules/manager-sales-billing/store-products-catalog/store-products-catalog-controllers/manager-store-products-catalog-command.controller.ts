// RESPONSIBILITY: Thin command HTTP controller for store product create, update & soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T> (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  StoreProductDeleteResponseDto,
  StoreProductResponseDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-dto/manager-store-products-catalog-response.dto';
import {
  CreateStoreProductDto,
  UpdateStoreProductDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-dto/manager-store-products-catalog-write.dto';
import { StoreProductUnauthenticatedException } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-exceptions/manager-store-products-catalog.exceptions';
import { ManagerStoreProductsCatalogOrchestratorService } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-services/manager-store-products-catalog-orchestrator.service';
import {
  AdjustStoreStockDto,
  ManagerStoreProductsStockAdjustService,
  type StockAdjustmentResult,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-services/manager-store-products-stock-adjust.service';

import type {
  StoreProductDeleteResultWire,
  StoreProductWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 3 catalog mutations. */
@ApiTags('Manager — Store Products Catalog')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/store')
export class ManagerStoreProductsCatalogCommandController {
  constructor(
    private readonly orchestrator: ManagerStoreProductsCatalogOrchestratorService,
    private readonly stockAdjustService: ManagerStoreProductsStockAdjustService,
  ) {}

  /** Creates a new branch store product SKU. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('products')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a store product SKU' })
  @ApiResponse({ status: HttpStatus.CREATED, type: StoreProductResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate SKU in caller branch.' })
  async createProduct(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateStoreProductDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StoreProductWire; requestId: string }> {
    if (!actor) throw new StoreProductUnauthenticatedException();
    const result = await this.orchestrator.createProduct(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates a store product SKU strictly inside caller branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('products/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Store product UUID to update.' })
  @ApiOperation({ summary: 'Update a store product SKU' })
  @ApiResponse({ status: HttpStatus.OK, type: StoreProductResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Product not found.' })
  async updateProduct(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateStoreProductDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StoreProductWire; requestId: string }> {
    if (!actor) throw new StoreProductUnauthenticatedException();
    const result = await this.orchestrator.updateProduct(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Adjusts SKU stock atomically (RESTOCK, DAMAGE, RETURN, ADJUSTMENT) with full audit trail. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('products/:id/adjust-stock')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Store product UUID.' })
  @ApiOperation({ summary: 'Adjust product stock quantity atomically with audit trail' })
  async adjustStock(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: AdjustStoreStockDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StockAdjustmentResult; requestId: string }> {
    if (!actor) throw new StoreProductUnauthenticatedException();
    const result = await this.stockAdjustService.adjustStock(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes a store product SKU strictly scoped to caller branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete('products/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Store product UUID to soft-delete.' })
  @ApiOperation({ summary: 'Soft-delete a store product SKU' })
  @ApiResponse({ status: HttpStatus.OK, type: StoreProductDeleteResponseDto })
  async deleteProduct(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StoreProductDeleteResultWire; requestId: string }> {
    if (!actor) throw new StoreProductUnauthenticatedException();
    const result = await this.orchestrator.deleteProduct(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
