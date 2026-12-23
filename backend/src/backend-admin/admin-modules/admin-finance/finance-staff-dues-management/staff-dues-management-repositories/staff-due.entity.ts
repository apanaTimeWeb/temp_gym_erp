// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.staff_dues (Rules 0G, 39A, 58, 72, 95).
// FLOW: admin-finance/finance-staff-dues-management -> StaffDueEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Staff dues settlement status enum. */
export enum StaffDueStatus {
  OPEN = 'OPEN',
  PARTIAL = 'PARTIAL',
  SETTLED = 'SETTLED',
}

/** Tracks pending balances payable to or recoverable from staff. */
@Entity({ name: 'staff_dues' })
export class StaffDueEntity extends BaseTenantEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'due_minor', type: 'integer', default: 0 })
  dueMinor!: number;

  @Column({ name: 'settled_minor', type: 'integer', default: 0 })
  settledMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: StaffDueStatus,
    enumName: 'staff_dues_status_enum',
    default: StaffDueStatus.OPEN,
  })
  status!: StaffDueStatus;
}
