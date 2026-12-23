// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.store_order_items (Rules 0G, 39A, 58, 72).
// FLOW: manager-sales-billing/store-order-management -> StoreOrderItemEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Individual line items linked to store_orders and store_products. */
@Entity({ name: 'store_order_items' })
export class StoreOrderItemEntity extends BaseBranchEntity {
  @Column({ name: 'order_id', type: 'uuid' })
  orderId!: string;

  @Column({ name: 'product_id', type: 'uuid' })
  productId!: string;

  @Column({ name: 'quantity', type: 'integer' })
  quantity!: number;

  @Column({ name: 'unit_price_minor', type: 'integer' })
  unitPriceMinor!: number;

  @Column({ name: 'line_total_minor', type: 'integer' })
  lineTotalMinor!: number;
}
