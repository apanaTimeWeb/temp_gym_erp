// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.store_products (Rules 0G, 39A, 58, 72, 109).
// FLOW: manager-sales-billing/store-products-catalog -> StoreProductEntity (single owner for TENANT_DB.store_products).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Branch retail store product SKU catalog (integer minor-unit prices & non-negative stock). */
@Entity({ name: 'store_products' })
export class StoreProductEntity extends BaseBranchEntity {
  @Column({ name: 'sku', type: 'varchar', length: 64, comment: 'Unique active SKU per branch.' })
  sku!: string;

  @Column({ name: 'name', type: 'varchar', length: 140, comment: 'Customer-facing product display name.' })
  name!: string;

  @Column({ name: 'category', type: 'varchar', length: 64, default: 'GENERAL', comment: 'Catalog category label.' })
  category!: string;

  @Column({ name: 'price_minor', type: 'integer', comment: 'Selling price in integer minor units (Rule 109).' })
  priceMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO-4217 uppercase 3-letter currency code.' })
  currency!: string;

  @Column({ name: 'stock_qty', type: 'integer', default: 0, comment: 'Non-negative on-hand inventory units.' })
  stockQty!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true, comment: 'Catalog visibility toggle.' })
  isActive!: boolean;

  @Column({ name: 'description', type: 'varchar', length: 1000, nullable: true, comment: 'Optional product description.' })
  description!: string | null;

  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true, comment: 'Optional HTTPS product image URL.' })
  imageUrl!: string | null;

  @Column({ name: 'unit', type: 'varchar', length: 40, nullable: true, comment: 'Unit label such as Tub, Piece, Bottle.' })
  unit!: string | null;

  @Column({ name: 'barcode', type: 'varchar', length: 64, nullable: true, comment: 'Optional barcode/EAN identifier.' })
  barcode!: string | null;

  @Column({ name: 'cost_price_minor', type: 'integer', nullable: true, comment: 'Optional purchase cost in integer minor units.' })
  costPriceMinor!: number | null;

  @Column({ name: 'reorder_threshold', type: 'integer', default: 10, comment: 'Low-stock alert threshold quantity.' })
  reorderThreshold!: number;

  @Column({ name: 'created_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who created the SKU.' })
  createdById!: string | null;

  @Column({ name: 'updated_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who last updated the SKU.' })
  updatedById!: string | null;
}
