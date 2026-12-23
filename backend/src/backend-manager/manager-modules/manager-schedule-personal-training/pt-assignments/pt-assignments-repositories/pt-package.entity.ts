// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.pt_packages (Rules 0G, 39A, 58, 72).
// FLOW: manager-schedule-personal-training/pt-assignments -> PtPackageEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Personal-training session package catalog. */
@Entity({ name: 'pt_packages' })
export class PtPackageEntity extends BaseBranchEntity {
  @Column({ name: 'name', type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'session_count', type: 'integer' })
  sessionCount!: number;

  @Column({ name: 'price_minor', type: 'integer' })
  priceMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'validity_days', type: 'integer', default: 30 })
  validityDays!: number;
}
