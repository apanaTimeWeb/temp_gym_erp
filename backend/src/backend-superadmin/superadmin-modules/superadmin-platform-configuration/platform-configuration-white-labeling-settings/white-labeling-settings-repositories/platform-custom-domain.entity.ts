// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_custom_domains (Rules 39A, 58, 95).
// FLOW: platform-configuration-white-labeling-settings -> PlatformCustomDomainEntity.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Verification lifecycle states for white-label tenant domains. */
export enum PlatformDomainStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  FAILED = 'FAILED',
  DISABLED = 'DISABLED',
}

/** Custom white-label domain mapping table per gym tenant. */
@Entity({ name: 'platform_custom_domains' })
export class PlatformCustomDomainEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'domain', type: 'varchar', length: 253 })
  domain!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformDomainStatus,
    enumName: 'plat_domain_status_enum',
    default: PlatformDomainStatus.PENDING,
  })
  status!: PlatformDomainStatus;

  @Column({ name: 'verified_at', type: 'timestamptz', nullable: true })
  verifiedAt!: Date | null;
}
