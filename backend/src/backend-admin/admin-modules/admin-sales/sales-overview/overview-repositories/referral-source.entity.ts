// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.referral_sources (Rules 0G, 39A, 58).
// FLOW: admin-sales/sales-overview -> ReferralSourceEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Catalog of lead/member referral attribution sources. */
@Entity({ name: 'referral_sources' })
export class ReferralSourceEntity extends BaseTenantEntity {
  @Column({ name: 'code', type: 'varchar', length: 40 })
  code!: string;

  @Column({ name: 'label', type: 'varchar', length: 100 })
  label!: string;

  @Column({ name: 'description', type: 'varchar', length: 250, nullable: true })
  description!: string | null;

  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}
