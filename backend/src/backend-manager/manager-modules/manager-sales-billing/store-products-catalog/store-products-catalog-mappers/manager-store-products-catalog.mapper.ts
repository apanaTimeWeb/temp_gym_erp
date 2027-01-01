// RESPONSIBILITY: Pure entity <-> domain <-> wire mappers for store-products-catalog (Rules 34, 82A, 109).
// FLOW: ReadRepo -> toStoreProductDomain() -> toStoreProductWire() -> ResponseInterceptor.

import type { StoreProductEntity } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/store-product.entity';
import type {
  StoreProductDomain,
  StoreProductWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';

/** Converts a TypeORM StoreProductEntity into a framework-free domain object. */
export function toStoreProductDomain(entity: StoreProductEntity): StoreProductDomain {
  return {
    id: entity.id,
    gymId: entity.gymId,
    branchId: entity.branchId,
    sku: entity.sku,
    name: entity.name,
    category: entity.category,
    priceMinor: Number(entity.priceMinor),
    currency: entity.currency,
    stockQty: Number(entity.stockQty),
    isActive: entity.isActive,
    description: entity.description,
    imageUrl: entity.imageUrl,
    unit: entity.unit,
    barcode: entity.barcode,
    costPriceMinor: entity.costPriceMinor === null ? null : Number(entity.costPriceMinor),
    reorderThreshold: Number(entity.reorderThreshold),
    createdById: entity.createdById,
    updatedById: entity.updatedById,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

/** Projects StoreProductDomain to exact FE `Product` wire contract (+ ISO-4217 currency). */
export function toStoreProductWire(domain: StoreProductDomain): StoreProductWire {
  return {
    id: domain.id,
    name: domain.name,
    category: domain.category,
    price: domain.priceMinor,
    stock: domain.stockQty,
    isActive: domain.isActive,
    currency: domain.currency,
    sku: domain.sku,
    reorderThreshold: domain.reorderThreshold,
    ...(domain.description !== null ? { description: domain.description } : {}),
    ...(domain.imageUrl !== null ? { imageUrl: domain.imageUrl } : {}),
    ...(domain.unit !== null ? { unit: domain.unit } : {}),
    ...(domain.barcode !== null ? { barcode: domain.barcode } : {}),
    ...(domain.costPriceMinor !== null ? { costPrice: domain.costPriceMinor } : {}),
  };
}
