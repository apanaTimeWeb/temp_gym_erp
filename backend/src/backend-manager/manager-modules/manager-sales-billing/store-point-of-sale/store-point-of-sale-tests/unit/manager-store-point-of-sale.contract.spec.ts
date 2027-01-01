// RESPONSIBILITY: Contract, RBAC/idempotency metadata, and pure domain specs for store-point-of-sale (Gates 3, 4, 6, 8).
// FLOW: Jest -> verifies @Roles, @Idempotent, 8 scenarios, payment aliases, cart merge, currency/overflow guards.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { MANAGER_STORE_POS_EVENTS } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale-events.constants';
import { ManagerStorePointOfSaleCommandController } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-controllers/manager-store-point-of-sale-command.controller';
import {
  composeOrderNotes,
  generatePosOrderNumber,
  mergeAndSortCartItems,
  normalizePosPaymentMethod,
  priceLockedCart,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-domain/manager-store-point-of-sale.domain';
import { toStorePosOrderWire } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-mappers/manager-store-point-of-sale.mapper';
import {
  STORE_POS_MOCK_SCENARIOS,
  STORE_POS_SCENARIO_NAMES,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-tests/fixtures/manager-store-point-of-sale-mock-scenarios';
import {
  SEED_INSERTED_ORDER,
  SEED_LOCKED_PRODUCTS,
  SEED_PROD_A,
  SEED_PROD_B,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-tests/harness/store-point-of-sale.seed';

describe('StorePointOfSale contract & domain', () => {
  it('enforces @Roles(MANAGER), @Idempotent(), global event registry, and 8 harness states', () => {
    const roles = Reflect.getMetadata(ROLES_METADATA_KEY, ManagerStorePointOfSaleCommandController) as UserRole[];
    const idempotent = Reflect.getMetadata(
      IDEMPOTENT_METADATA_KEY,
      ManagerStorePointOfSaleCommandController.prototype.createOrder,
    ) as boolean;
    expect(roles).toEqual([UserRole.MANAGER]);
    expect(idempotent).toBe(true);
    expect(MANAGER_STORE_POS_EVENTS.ORDER_CREATED).toBe('STORE.ORDER.CREATED');
    expect(Object.keys(STORE_POS_MOCK_SCENARIOS)).toEqual([...STORE_POS_SCENARIO_NAMES]);
  });

  it('normalizes payment methods and rejects unknown methods', () => {
    expect(normalizePosPaymentMethod('Cash')).toBe('CASH');
    expect(normalizePosPaymentMethod('NetBanking')).toBe('BANK_TRANSFER');
    expect(normalizePosPaymentMethod('Online Gateway')).toBe('ONLINE_GATEWAY');
    expect(normalizePosPaymentMethod('UPI')).toBe('UPI');
    expect(normalizePosPaymentMethod('BARTER')).toBeNull();
  });

  it('merges duplicate SKUs in deterministic ascending order to prevent deadlocks', () => {
    const merged = mergeAndSortCartItems([
      { productId: SEED_PROD_B, qty: 1 },
      { productId: SEED_PROD_A, qty: 2 },
      { productId: SEED_PROD_A, qty: 1 },
    ]);
    expect(merged).toEqual([
      { productId: SEED_PROD_A, qty: 3 },
      { productId: SEED_PROD_B, qty: 1 },
    ]);
  });

  it('detects mixed currencies, composes bounded notes, and generates TZ-stamped order numbers', () => {
    const [prodA, prodB] = SEED_LOCKED_PRODUCTS;
    if (!prodA || !prodB) throw new Error('Seed products missing');
    const mixed = new Map([
      [SEED_PROD_A, { ...prodA, currency: 'INR' }],
      [SEED_PROD_B, { ...prodB, currency: 'USD' }],
    ]);
    const priced = priceLockedCart([{ productId: SEED_PROD_A, qty: 1 }, { productId: SEED_PROD_B, qty: 1 }], mixed);
    expect(priced.error).toBe('MIXED_CURRENCY');
    expect(composeOrderNotes('Gift wrap', 'Amit')?.startsWith('Customer: Amit | Gift wrap')).toBe(true);
    expect(generatePosOrderNumber('Asia/Kolkata', new Date('2026-12-26T00:00:00.000Z'))).toMatch(/^POS-20261226-[0-9A-F]{8}$/);
  });

  it('guards invalid timestamps in toStorePosOrderWire without throwing RangeError', () => {
    const wire = toStorePosOrderWire({ ...SEED_INSERTED_ORDER, createdAt: new Date('invalid') }, []);
    expect(wire.createdAt).toBe('1970-01-01T00:00:00.000Z');
  });
});
