// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.pt_packages (Rules 0G, 39A, 58, 72, 109).
// FLOW: manager-schedule-personal-training/pt-assignments -> PtPackageEntity (single owner for TENANT_DB.pt_packages).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Personal-training session package catalog (integer minor-unit prices). */
@Entity({ name: 'pt_packages' })
export class PtPackageEntity extends BaseBranchEntity {
  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Display title of the PT package.' })
  name!: string;

  @Column({ name: 'description', type: 'varchar', length: 500, nullable: true, comment: 'Optional package summary description.' })
  description!: string | null;

  @Column({ name: 'session_count', type: 'integer', comment: 'Total number of PT sessions included (> 0).' })
  sessionCount!: number;

  @Column({ name: 'price_minor', type: 'integer', comment: 'Authoritative package price in integer minor units (Rule 109).' })
  priceMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO-4217 uppercase 3-letter currency code.' })
  currency!: string;

  @Column({ name: 'validity_days', type: 'integer', default: 30, comment: 'Package validity window in calendar days (> 0).' })
  validityDays!: number;
}
