// RESPONSIBILITY: Deterministic minor-unit fixtures for store-point-of-sale unit specs (Gate 8).
// FLOW: Unit & contract specs -> import immutable seed objects.

import { UserRole } from '@/core/constants/auth.roles.constants';

import type {
  StorePosInsertedOrder,
  StorePosLockedProductRow,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-types/manager-store-point-of-sale.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

export const SEED_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const SEED_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const SEED_REQUEST_ID = '33333333-3333-4333-8333-333333333333';
export const SEED_IDEMPOTENCY_KEY = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const SEED_PROD_A = '66666666-6666-4666-8666-666666666666';
export const SEED_PROD_B = '77777777-7777-4777-8777-777777777777';
export const SEED_MEMBER_ID = '88888888-8888-4888-8888-888888888888';

export const SEED_MANAGER_ACTOR: AuthenticatedActor = {
  userId: '44444444-4444-4444-8444-444444444444',
  role: UserRole.MANAGER,
  deviceSessionId: '55555555-5555-4555-8555-555555555555',
  permVersion: 1,
};

export const SEED_LOCKED_PRODUCTS: StorePosLockedProductRow[] = [
  { id: SEED_PROD_A, name: 'Whey Protein 1kg', unit: 'Tub', price_minor: 250000, currency: 'INR', stock_qty: 10, is_active: true },
  { id: SEED_PROD_B, name: 'Creatine 250g', unit: 'Jar', price_minor: 90000, currency: 'INR', stock_qty: 5, is_active: true },
];

export const SEED_INSERTED_ORDER: StorePosInsertedOrder = {
  id: '99999999-9999-4999-8999-999999999999',
  orderNumber: 'POS-20261226-ABCD1234',
  totalMinor: 590000,
  gstAmountMinor: 0,
  currency: 'INR',
  method: 'UPI',
  status: 'PAID',
  returnStatus: 'NONE',
  notes: null,
  memberId: null,
  createdAt: new Date('2026-12-26T08:42:19.000Z'),
};
