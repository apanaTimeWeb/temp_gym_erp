// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.store_order_items (Rules 0G, 39A, 58, 72, 109).
// FLOW: manager-sales-billing/store-order-management -> StoreOrderItemEntity (single owner for TENANT_DB.store_order_items).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Individual line items linked to store_orders and store_products (integer minor units). */
@Entity({ name: 'store_order_items' })
export class StoreOrderItemEntity extends BaseBranchEntity {
  @Column({ name: 'order_id', type: 'uuid', comment: 'FK ref to TENANT_DB.store_orders.id.' })
  orderId!: string;

  @Column({ name: 'product_id', type: 'uuid', comment: 'FK ref to TENANT_DB.store_products.id.' })
  productId!: string;

  @Column({ name: 'quantity', type: 'integer', comment: 'Positive line item quantity.' })
  quantity!: number;

  @Column({ name: 'unit_price_minor', type: 'integer', comment: 'Snapshot unit price in integer minor units.' })
  unitPriceMinor!: number;

  @Column({ name: 'line_total_minor', type: 'integer', comment: 'Snapshot line subtotal in integer minor units.' })
  lineTotalMinor!: number;
}
