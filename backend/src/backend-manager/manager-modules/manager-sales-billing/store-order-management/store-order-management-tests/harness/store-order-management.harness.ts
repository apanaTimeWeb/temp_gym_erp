// RESPONSIBILITY: Isolated NestJS test harness wiring read-only store-order-management with mocked core infra (Gate 8, Rule 112).
// FLOW: Unit specs -> createStoreOrderManagementHarness() -> exercises query service cleanly offline.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { ManagerStoreOrderManagementReadRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/manager-store-order-management-read.repository';
import { ManagerStoreOrderManagementQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-services/manager-store-order-management-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-tests/harness/store-order-management.seed';

export interface StoreOrderManagementHarness {
  queryService: ManagerStoreOrderManagementQueryService;
  readRepo: {
    findPaginatedWithItems: jest.Mock;
    findByIdWithItems: jest.Mock;
  };
}

/** Creates an isolated TestingModule for read-only order-history queries. */
export async function createStoreOrderManagementHarness(): Promise<StoreOrderManagementHarness> {
  const readRepo = {
    findPaginatedWithItems: jest.fn(),
    findByIdWithItems: jest.fn(),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerStoreOrderManagementQueryService,
      { provide: ManagerStoreOrderManagementReadRepository, useValue: readRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => HARNESS_GYM_ID,
          getBranchId: () => HARNESS_BRANCH_ID,
          getRequestId: () => HARNESS_REQUEST_ID,
        },
      },
    ],
  }).compile();

  return {
    queryService: moduleRef.get(ManagerStoreOrderManagementQueryService),
    readRepo,
  };
}
