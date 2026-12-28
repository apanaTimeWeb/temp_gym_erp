// RESPONSIBILITY: Deterministic seed builders for store-products-catalog isolated test harness (Rule 0G-B, Gate 8).
// FLOW: Test harness & unit specs -> buildSeededProductEntity().

import { StoreProductEntity } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/store-product.entity';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-000000000001';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-000000000002';
export const HARNESS_ACTOR_ID = '33333333-3333-4333-8333-000000000003';
export const HARNESS_PRODUCT_ID = '44444444-4444-4444-8444-000000000004';
export const HARNESS_REQUEST_ID = '55555555-5555-4555-8555-000000000005';

/** Builds a TypeORM StoreProductEntity mimicking repository results. */
export function buildSeededProductEntity(
  overrides: Partial<StoreProductEntity> = {},
): StoreProductEntity {
  const entity = new StoreProductEntity();
  entity.id = HARNESS_PRODUCT_ID;
  entity.gymId = HARNESS_GYM_ID;
  entity.branchId = HARNESS_BRANCH_ID;
  entity.sku = 'SUP-WHEY-001';
  entity.name = 'Whey Protein (2kg)';
  entity.category = 'Supplements';
  entity.priceMinor = 450000;
  entity.currency = 'INR';
  entity.stockQty = 25;
  entity.isActive = true;
  entity.description = 'Gold Standard Whey';
  entity.imageUrl = 'https://cdn.example.com/whey.webp';
  entity.unit = 'Tub';
  entity.barcode = '8901234567890';
  entity.costPriceMinor = 380000;
  entity.reorderThreshold = 10;
  entity.createdById = HARNESS_ACTOR_ID;
  entity.updatedById = HARNESS_ACTOR_ID;
  entity.createdAt = new Date('2026-12-01T10:00:00.000Z');
  entity.updatedAt = new Date('2026-12-01T10:00:00.000Z');
  Object.assign(entity, overrides);
  return entity;
}
