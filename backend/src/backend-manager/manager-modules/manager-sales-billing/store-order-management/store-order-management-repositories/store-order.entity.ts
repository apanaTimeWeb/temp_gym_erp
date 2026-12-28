// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.store_orders (Rules 0G, 39A, 58, 72, 95, 109).
// FLOW: manager-sales-billing/store-order-management -> StoreOrderEntity (single owner for TENANT_DB.store_orders).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Retail POS order lifecycle statuses (Rule 95 canonical SCREAMING_SNAKE_CASE). */
export enum StoreOrderStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

/** Retail order return/refund lifecycle statuses matching FE `STORE_RETURN_STATUS_VALUES`. */
export enum StoreOrderReturnStatus {
  NONE = 'NONE',
  PARTIAL = 'PARTIAL',
  FULL = 'FULL',
}

/** Branch retail store order header entity (integer minor units only — Rule 109). */
@Entity({ name: 'store_orders' })
export class StoreOrderEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid', nullable: true, comment: 'Optional FK ref to TENANT_DB.members.id.' })
  memberId!: string | null;

  @Column({ name: 'order_number', type: 'varchar', length: 48, comment: 'Unique active order number per gym.' })
  orderNumber!: string;

  @Column({ name: 'total_minor', type: 'integer', default: 0, comment: 'Total order amount in integer minor units.' })
  totalMinor!: number;

  @Column({ name: 'gst_amount_minor', type: 'integer', default: 0, comment: 'Applied GST amount in integer minor units.' })
  gstAmountMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO-4217 uppercase 3-letter currency code.' })
  currency!: string;

  @Column({ name: 'method', type: 'varchar', length: 32, nullable: true, comment: 'Payment method (CASH, UPI, CARD, BANK_TRANSFER, CHEQUE, ONLINE_GATEWAY).' })
  method!: string | null;

  @Column({ name: 'notes', type: 'varchar', length: 500, nullable: true, comment: 'Optional cashier/manager order notes.' })
  notes!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: StoreOrderStatus,
    enumName: 'store_orders_status_enum',
    default: StoreOrderStatus.PENDING,
    comment: 'Order payment lifecycle status.',
  })
  status!: StoreOrderStatus;

  @Column({
    name: 'return_status',
    type: 'enum',
    enum: StoreOrderReturnStatus,
    enumName: 'store_orders_return_status_enum',
    default: StoreOrderReturnStatus.NONE,
    comment: 'Return/refund status (NONE, PARTIAL, FULL).',
  })
  returnStatus!: StoreOrderReturnStatus;
}
