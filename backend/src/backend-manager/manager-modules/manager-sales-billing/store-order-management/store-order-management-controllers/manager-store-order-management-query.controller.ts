// RESPONSIBILITY: Thin read-only HTTP controller for store order history list and detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerStoreOrderFormatQueryDto,
  ManagerStoreOrderListQueryDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-dto/manager-store-order-management-query.dto';
import {
  StoreOrderListResponseDto,
  StoreOrderResponseDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-dto/manager-store-order-management-response.dto';
import { StoreOrderUnauthenticatedException } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-exceptions/manager-store-order-management.exceptions';
import {
  mapStoreOrderDetailToRag,
  mapStoreOrdersListToRag,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-mappers/manager-store-order-management-rag.mapper';
import { ManagerStoreOrderManagementQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-services/manager-store-order-management-query.service';

import type {
  StoreOrderListServiceResult,
  StoreOrderWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-types/manager-store-order-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller serving `/api/v1/manager/store/orders` (order creation lives in store-point-of-sale). */
@ApiTags('Manager — Store Order Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/store/orders')
export class ManagerStoreOrderManagementQueryController {
  constructor(private readonly queryService: ManagerStoreOrderManagementQueryService) {}

  /** Lists paginated branch store orders returning `{ orders, total }` + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly orders: StoreOrderWire[]; readonly total: number }>(mapStoreOrdersListToRag)
  @Get()
  @ApiOperation({ summary: 'List branch store order history with date, method, status, and search filters' })
  @ApiResponse({ status: HttpStatus.OK, type: StoreOrderListResponseDto })
  async fetchOrders(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerStoreOrderListQueryDto,
  ): Promise<StoreOrderListServiceResult> {
    if (!actor) throw new StoreOrderUnauthenticatedException();
    return this.queryService.findAllOrders(query);
  }

  /** Fetches a single branch store order detail by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<StoreOrderWire>(mapStoreOrderDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Store order UUID scoped to caller gymId and branchId.' })
  @ApiOperation({ summary: 'Fetch store order detail by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: StoreOrderResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Order not found.' })
  async fetchOrderById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerStoreOrderFormatQueryDto,
  ): Promise<StoreOrderWire> {
    if (!actor) throw new StoreOrderUnauthenticatedException();
    return this.queryService.findOrderByIdOrThrow(id);
  }
}
