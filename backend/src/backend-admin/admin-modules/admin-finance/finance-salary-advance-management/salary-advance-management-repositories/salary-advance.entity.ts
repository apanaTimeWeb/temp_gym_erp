// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.salary_advances (Rules 0G, 39A, 58, 72, 95).
// FLOW: admin-finance/finance-salary-advance-management -> SalaryAdvanceEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Salary advance workflow status enum. */
export enum SalaryAdvanceStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  DISBURSED = 'DISBURSED',
  RECOVERED = 'RECOVERED',
  REJECTED = 'REJECTED',
}

/** Staff salary advance ledger (minor units only). */
@Entity({ name: 'salary_advances' })
export class SalaryAdvanceEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'amount_minor', type: 'integer' })
  amountMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'reason', type: 'varchar', length: 300, nullable: true })
  reason!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: SalaryAdvanceStatus,
    enumName: 'salary_advances_status_enum',
    default: SalaryAdvanceStatus.PENDING,
  })
  status!: SalaryAdvanceStatus;
}
