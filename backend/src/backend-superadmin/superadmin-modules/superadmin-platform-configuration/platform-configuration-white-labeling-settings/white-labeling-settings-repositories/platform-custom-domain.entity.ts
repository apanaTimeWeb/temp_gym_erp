// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_custom_domains (Rules 39A, 58, 95, 115).
// FLOW: platform-configuration-white-labeling-settings -> PlatformCustomDomainEntity (read-only join by Unit 09).

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import {
  PlatformDomainSslStatus,
  PlatformDomainStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.enums';

/** Custom white-label domain mapping table per gym tenant (FK to platform_gyms). */
@Entity({ name: 'platform_custom_domains' })
export class PlatformCustomDomainEntity extends BaseMasterEntity {
  @Column({
    name: 'gym_id',
    type: 'uuid',
    comment: 'Owning gym UUID (FK_plat_domains_gyms_gym_id).',
  })
  gymId!: string;

  @Column({
    name: 'domain',
    type: 'varchar',
    length: 253,
    comment: 'Normalized custom hostname unique while active (UQ_plat_domains_domain_active).',
  })
  domain!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PlatformDomainStatus,
    enumName: 'plat_domain_status_enum',
    default: PlatformDomainStatus.PENDING,
    comment: 'DNS verification state: PENDING, VERIFIED, FAILED, or DISABLED.',
  })
  status!: PlatformDomainStatus;

  @Column({
    name: 'ssl_status',
    type: 'enum',
    enum: PlatformDomainSslStatus,
    enumName: 'plat_domain_ssl_status_enum',
    default: PlatformDomainSslStatus.PENDING,
    comment: 'TLS certificate provisioning state: PENDING, ISSUED, or FAILED.',
  })
  sslStatus!: PlatformDomainSslStatus;

  @Column({
    name: 'logo_url',
    type: 'varchar',
    length: 500,
    nullable: true,
    comment: 'Optional white-label app logo URL.',
  })
  logoUrl!: string | null;

  @Column({
    name: 'primary_color',
    type: 'varchar',
    length: 32,
    nullable: true,
    comment: 'Optional brand hex primary color code.',
  })
  primaryColor!: string | null;

  @Column({
    name: 'verified_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp recorded when domain transitioned to VERIFIED.',
  })
  verifiedAt!: Date | null;
}
