// RESPONSIBILITY: Read-only query service for branch store order history list and detail lookups (Rules 12, 39, 109).
// FLOW: QueryController -> QueryService -> ReadRepo -> Mapper -> ApiSuccess<T>.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  STORE_ORDER_LIMITS,
  STORE_ORDER_PATTERNS,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-constants/manager-store-order-management.constants';
import { assertValidOrderDateRange } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-domain/manager-store-order-management.domain';
import {
  StoreOrderInvalidIdException,
  StoreOrderNotFoundException,
  StoreOrderQueryFailedException,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-exceptions/manager-store-order-management.exceptions';
import {
  toStoreOrderDomain,
  toStoreOrderWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-mappers/manager-store-order-management.mapper';
import { ManagerStoreOrderManagementReadRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/manager-store-order-management-read.repository';

import type { ManagerStoreOrderListQueryDto } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-dto/manager-store-order-management-query.dto';
import type {
  StoreOrderListServiceResult,
  StoreOrderWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-types/manager-store-order-management.types';

/** Read-only query service enforcing tenant/branch scoping, date-range checks, and honest DB error propagation. */
@Injectable()
export class ManagerStoreOrderManagementQueryService {
  private readonly logger = new Logger(ManagerStoreOrderManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerStoreOrderManagementReadRepository,
  ) {}

  /** Lists paginated store orders with batched line items returning `{ orders, total }` + PaginationMeta. */
  async findAllOrders(
    query: ManagerStoreOrderListQueryDto,
  ): Promise<StoreOrderListServiceResult> {
    assertValidOrderDateRange(query.startDate, query.endDate);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? STORE_ORDER_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? STORE_ORDER_LIMITS.DEFAULT_LIMIT;

    try {
      const { orders, itemsByOrderId, total } = await this.readRepo.findPaginatedWithItems({
        gymId,
        branchId,
        page,
        limit,
        search: query.search,
        method: query.method,
        status: query.status,
        startDate: query.startDate,
        endDate: query.endDate,
        sortOrder: query.sortOrder ?? 'DESC',
      });
      return {
        data: {
          orders: orders.map((order) =>
            toStoreOrderWire(toStoreOrderDomain(order, itemsByOrderId.get(order.id) ?? [])),
          ),
          total,
        },
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(
        `Store orders list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new StoreOrderQueryFailedException();
    }
  }

  /** Fetches a single order by UUID strictly scoped to caller branch (400 invalid UUID, 404 absent). */
  async findOrderByIdOrThrow(id: string): Promise<StoreOrderWire> {
    if (!STORE_ORDER_PATTERNS.UUID.test(id)) throw new StoreOrderInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const result = await this.readRepo.findByIdWithItems(gymId, branchId, id);
      if (!result) throw new StoreOrderNotFoundException();
      return toStoreOrderWire(toStoreOrderDomain(result.order, result.items));
    } catch (error) {
      if (error instanceof StoreOrderNotFoundException) throw error;
      this.logger.error(
        `Store order detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new StoreOrderQueryFailedException();
    }
  }
}
