// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.store_products (Rules 0G, 39A, 58, 72).
// FLOW: manager-sales-billing/store-products-catalog -> StoreProductEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Branch retail store product SKU catalog (minor-unit prices & non-negative stock). */
@Entity({ name: 'store_products' })
export class StoreProductEntity extends BaseBranchEntity {
  @Column({ name: 'sku', type: 'varchar', length: 64 })
  sku!: string;

  @Column({ name: 'name', type: 'varchar', length: 140 })
  name!: string;

  @Column({ name: 'category', type: 'varchar', length: 64, default: 'GENERAL' })
  category!: string;

  @Column({ name: 'price_minor', type: 'integer' })
  priceMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'stock_qty', type: 'integer', default: 0 })
  stockQty!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}
