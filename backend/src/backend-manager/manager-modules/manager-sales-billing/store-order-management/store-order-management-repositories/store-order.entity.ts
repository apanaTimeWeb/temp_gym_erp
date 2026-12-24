// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.store_orders (Rules 0G, 39A, 58, 72, 95).
// FLOW: manager-sales-billing/store-order-management -> StoreOrderEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Retail POS order lifecycle statuses. */
export enum StoreOrderStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

/** Branch retail store order header entity (minor units only). */
@Entity({ name: 'store_orders' })
export class StoreOrderEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid', nullable: true })
  memberId!: string | null;

  @Column({ name: 'order_number', type: 'varchar', length: 48 })
  orderNumber!: string;

  @Column({ name: 'total_minor', type: 'integer', default: 0 })
  totalMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'method', type: 'varchar', length: 32, nullable: true })
  method!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: StoreOrderStatus,
    enumName: 'store_orders_status_enum',
    default: StoreOrderStatus.PENDING,
  })
  status!: StoreOrderStatus;
}
