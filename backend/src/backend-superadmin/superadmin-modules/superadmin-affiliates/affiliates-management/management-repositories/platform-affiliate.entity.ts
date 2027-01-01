// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_affiliates (Rules 39A, 58, 72, 95).
// FLOW: affiliates-management -> PlatformAffiliateEntity -> MASTER_DB.platform_affiliates.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Lifecycle statuses for platform referral affiliate partners (INACTIVE added via forward migration). */
export enum PlatformAffiliateStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  PAUSED = 'PAUSED',
  BLOCKED = 'BLOCKED',
}

/** Platform affiliate partner table storing integer commission bps and BIGINT minor units (never floats). */
@Entity({ name: 'platform_affiliates' })
export class PlatformAffiliateEntity extends BaseMasterEntity {
  @Column({ name: 'code', type: 'varchar', length: 40 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'email', type: 'varchar', length: 254 })
  email!: string;

  @Column({ name: 'phone', type: 'varchar', length: 24, nullable: true })
  phone!: string | null;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'commission_bps', type: 'integer', default: 1000 })
  commissionBps!: number;

  @Column({ name: 'total_referred', type: 'integer', default: 0 })
  totalReferred!: number;

  @Column({ name: 'referral_count', type: 'integer', default: 0 })
  referralCount!: number;

  @Column({ name: 'commission_earned_minor', type: 'bigint', default: 0 })
  commissionEarnedMinor!: string;

  @Column({ name: 'pending_payout_minor', type: 'bigint', default: 0 })
  pendingPayoutMinor!: string;

  @Column({ name: 'payout_details_encrypted', type: 'text', nullable: true })
  payoutDetailsEncrypted!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformAffiliateStatus,
    enumName: 'plat_aff_status_enum',
    default: PlatformAffiliateStatus.ACTIVE,
  })
  status!: PlatformAffiliateStatus;
}
