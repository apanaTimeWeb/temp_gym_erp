// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_affiliates (Rules 39A, 58, 72, 95).
// FLOW: affiliates-management -> PlatformAffiliateEntity -> MASTER_DB.platform_affiliates.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Lifecycle statuses for platform referral affiliate partners. */
export enum PlatformAffiliateStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  BLOCKED = 'BLOCKED',
}

/** Platform affiliate partner table storing integer commission basis points (never float %!). */
@Entity({ name: 'platform_affiliates' })
export class PlatformAffiliateEntity extends BaseMasterEntity {
  @Column({ name: 'code', type: 'varchar', length: 40 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'email', type: 'varchar', length: 254 })
  email!: string;

  @Column({ name: 'commission_bps', type: 'integer', default: 1000 })
  commissionBps!: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformAffiliateStatus,
    enumName: 'plat_aff_status_enum',
    default: PlatformAffiliateStatus.ACTIVE,
  })
  status!: PlatformAffiliateStatus;
}
