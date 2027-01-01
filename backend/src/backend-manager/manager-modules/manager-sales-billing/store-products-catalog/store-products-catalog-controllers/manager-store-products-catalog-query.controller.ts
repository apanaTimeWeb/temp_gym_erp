// RESPONSIBILITY: Thin read-only HTTP controller for store products list, detail, and summary KPIs with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerStoreProductsFormatQueryDto,
  ManagerStoreProductsListQueryDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-dto/manager-store-products-catalog-query.dto';
import {
  StoreProductListResponseDto,
  StoreProductResponseDto,
  StoreSummaryResponseDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-dto/manager-store-products-catalog-response.dto';
import { StoreProductUnauthenticatedException } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-exceptions/manager-store-products-catalog.exceptions';
import {
  mapStoreProductDetailToRag,
  mapStoreProductsListToRag,
  mapStoreSummaryToRag,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-mappers/manager-store-products-catalog-rag.mapper';
import { ManagerStoreProductsCatalogQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-services/manager-store-products-catalog-query.service';

import type {
  StoreProductListServiceResult,
  StoreProductWire,
  StoreSummaryWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller serving `/api/v1/manager/store/{products,summary}`. */
@ApiTags('Manager — Store Products Catalog')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/store')
export class ManagerStoreProductsCatalogQueryController {
  constructor(private readonly queryService: ManagerStoreProductsCatalogQueryService) {}

  /** Computes store summary KPIs combining catalog counts + settled PAID order metrics (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<StoreSummaryWire>(mapStoreSummaryToRag)
  @Get('summary')
  @ApiOperation({ summary: 'Fetch store catalog and settled order summary KPIs' })
  @ApiResponse({ status: HttpStatus.OK, type: StoreSummaryResponseDto })
  async fetchStoreSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerStoreProductsFormatQueryDto,
  ): Promise<StoreSummaryWire> {
    if (!actor) throw new StoreProductUnauthenticatedException();
    return this.queryService.fetchStoreSummary();
  }

  /** Lists paginated store products returning `{ products, total }` + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly products: StoreProductWire[]; readonly total: number }>(mapStoreProductsListToRag)
  @Get('products')
  @ApiOperation({ summary: 'List branch store products with filters, sorting, and pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: StoreProductListResponseDto })
  async fetchProducts(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerStoreProductsListQueryDto,
  ): Promise<StoreProductListServiceResult> {
    if (!actor) throw new StoreProductUnauthenticatedException();
    return this.queryService.findAllProducts(query);
  }

  /** Fetches a single store product by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<StoreProductWire>(mapStoreProductDetailToRag)
  @Get('products/:id')
  @ApiParam({ name: 'id', description: 'Store product UUID scoped to caller gymId and branchId.' })
  @ApiOperation({ summary: 'Fetch store product detail by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: StoreProductResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Product not found.' })
  async fetchProductById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerStoreProductsFormatQueryDto,
  ): Promise<StoreProductWire> {
    if (!actor) throw new StoreProductUnauthenticatedException();
    return this.queryService.findProductByIdOrThrow(id);
  }
}
