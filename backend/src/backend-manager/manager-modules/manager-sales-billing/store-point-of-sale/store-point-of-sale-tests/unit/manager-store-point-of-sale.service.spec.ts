// RESPONSIBILITY: Unit specs for StorePointOfSaleOrchestratorService & CommandController (Gates 1, 3, 4, 6, 8).
// FLOW: Jest -> verifies server-side price override protection, stock conflicts, missing products, auth denial, and idempotency replay header.

import {
  StorePosInsufficientStockException,
  StorePosInvalidMemberIdException,
  StorePosInvalidPaymentMethodException,
  StorePosProductUnavailableException,
  StorePosUnauthenticatedException,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-exceptions/manager-store-point-of-sale.exceptions';
import { createStorePosTestHarness } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-tests/harness/store-point-of-sale.harness';
import {
  SEED_BRANCH_ID,
  SEED_GYM_ID,
  SEED_IDEMPOTENCY_KEY,
  SEED_INSERTED_ORDER,
  SEED_LOCKED_PRODUCTS,
  SEED_MANAGER_ACTOR,
  SEED_MEMBER_ID,
  SEED_PROD_A,
  SEED_PROD_B,
  SEED_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-tests/harness/store-point-of-sale.seed';

import type { ManagerStorePointOfSaleCommandController } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-controllers/manager-store-point-of-sale-command.controller';
import type { ManagerStorePointOfSaleWriteRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-repositories/manager-store-point-of-sale-write.repository';
import type { ManagerStorePointOfSaleOrchestratorService } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-orchestrator.service';
import type { Response } from 'express';

interface BuiltPosHarness {
  orchestrator: ManagerStorePointOfSaleOrchestratorService;
  commandController: ManagerStorePointOfSaleCommandController;
  writeRepo: jest.Mocked<ManagerStorePointOfSaleWriteRepository>;
}

function buildHarness(replayed = false): BuiltPosHarness {
  const writeRepo = {
    findBusinessTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    memberExistsInBranch: jest.fn().mockResolvedValue(true),
    lockActiveProducts: jest.fn().mockResolvedValue(SEED_LOCKED_PRODUCTS),
    decrementStock: jest.fn().mockResolvedValue(true),
    insertOrder: jest.fn().mockResolvedValue(SEED_INSERTED_ORDER),
    insertOrderItems: jest.fn().mockResolvedValue([
      { id: 'item-1', productId: SEED_PROD_A, productName: 'Whey Protein 1kg', productUnit: 'Tub', qty: 2, unitPriceMinor: 250000 },
      { id: 'item-2', productId: SEED_PROD_B, productName: 'Creatine 250g', productUnit: 'Jar', qty: 1, unitPriceMinor: 90000 },
    ]),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<ManagerStorePointOfSaleWriteRepository>;
  const tenantContext = {
    getGymId: jest.fn().mockReturnValue(SEED_GYM_ID),
    getBranchId: jest.fn().mockReturnValue(SEED_BRANCH_ID),
    getRequestId: jest.fn().mockReturnValue(SEED_REQUEST_ID),
  };
  const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) };
  const unitOfWork = {
    execute: jest.fn().mockImplementation(async (_ds: unknown, work: (s: { manager: unknown }) => Promise<unknown>) =>
      work({ manager: {} }),
    ),
  };
  const idempotency = {
    executeOnce: jest.fn().mockImplementation(async (_args: unknown, work: () => Promise<{ statusCode: number; body: unknown }>) => {
      const res = await work();
      return { ...res, replayed };
    }),
  };
  return {
    ...createStorePosTestHarness({ tenantContext, tenantDbManager, unitOfWork, idempotency, writeRepo }),
    writeRepo,
  };
}

function mockResponse(): Response {
  return { status: jest.fn().mockReturnThis(), setHeader: jest.fn().mockReturnThis() } as unknown as Response;
}

describe('ManagerStorePointOfSaleOrchestratorService & Controller', () => {
  it('computes authoritative minor-unit total ignoring tampered client price/total/status', async () => {
    const { commandController, writeRepo } = buildHarness();
    const res = mockResponse();
    const body = await commandController.createOrder(
      SEED_MANAGER_ACTOR,
      {
        items: [
          { productId: SEED_PROD_A, qty: 2, price: 1 },
          { productId: SEED_PROD_B, qty: 1, price: 1 },
        ],
        method: 'UPI',
        total: 2,
        status: 'COMPLETED',
      },
      SEED_IDEMPOTENCY_KEY,
      undefined,
      res,
    );
    expect(writeRepo.insertOrder).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ totalMinor: 590000, method: 'UPI' }));
    expect(body.data.status).toBe('PAID');
    expect(body.data.returnStatus).toBe('NONE');
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('sets X-Cache idempotency hit header on exact retry replay', async () => {
    const { commandController } = buildHarness(true);
    const res = mockResponse();
    await commandController.createOrder(
      SEED_MANAGER_ACTOR,
      { items: [{ productId: SEED_PROD_A, qty: 1 }, { productId: SEED_PROD_B, qty: 1 }], method: 'Cash' },
      SEED_IDEMPOTENCY_KEY,
      undefined,
      res,
    );
    expect(res.setHeader).toHaveBeenCalledWith('x-cache', 'IDEMPOTENCY_HIT');
  });

  it('rejects missing actor, unsupported payment method, and cross-branch memberId', async () => {
    const { commandController, orchestrator, writeRepo } = buildHarness();
    await expect(
      commandController.createOrder(undefined, { items: [{ productId: SEED_PROD_A, qty: 1 }], method: 'CASH' }, SEED_IDEMPOTENCY_KEY, undefined, mockResponse()),
    ).rejects.toThrow(StorePosUnauthenticatedException);
    await expect(
      orchestrator.placeOrder(SEED_MANAGER_ACTOR, { items: [{ productId: SEED_PROD_A, qty: 1 }], method: 'CRYPTO' }, SEED_IDEMPOTENCY_KEY),
    ).rejects.toThrow(StorePosInvalidPaymentMethodException);
    writeRepo.memberExistsInBranch.mockResolvedValueOnce(false);
    await expect(
      orchestrator.placeOrder(SEED_MANAGER_ACTOR, { items: [{ productId: SEED_PROD_A, qty: 1 }, { productId: SEED_PROD_B, qty: 1 }], method: 'CASH', customerId: SEED_MEMBER_ID }, SEED_IDEMPOTENCY_KEY),
    ).rejects.toThrow(StorePosInvalidMemberIdException);
  });

  it('throws 404 when a SKU is missing/inactive and 409 when stock is insufficient', async () => {
    const { orchestrator, writeRepo } = buildHarness();
    const firstProd = SEED_LOCKED_PRODUCTS[0];
    if (!firstProd) throw new Error('Seed product missing');
    writeRepo.lockActiveProducts.mockResolvedValueOnce([firstProd]);
    await expect(
      orchestrator.placeOrder(SEED_MANAGER_ACTOR, { items: [{ productId: SEED_PROD_A, qty: 1 }, { productId: SEED_PROD_B, qty: 1 }], method: 'CASH' }, SEED_IDEMPOTENCY_KEY),
    ).rejects.toThrow(StorePosProductUnavailableException);

    await expect(
      orchestrator.placeOrder(SEED_MANAGER_ACTOR, { items: [{ productId: SEED_PROD_A, qty: 11 }, { productId: SEED_PROD_B, qty: 1 }], method: 'CASH' }, SEED_IDEMPOTENCY_KEY),
    ).rejects.toThrow(StorePosInsufficientStockException);
  });
});
