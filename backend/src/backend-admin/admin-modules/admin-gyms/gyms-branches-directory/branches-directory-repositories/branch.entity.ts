// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.branches (Rules 0G, 39A, 58, 71, 72).
// FLOW: admin-gyms/gyms-branches-directory -> BranchEntity -> TENANT_DB.branches.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Gym branch entity anchored inside TENANT_DB (logical gym_id -> MASTER_DB.platform_gyms.id). */
@Entity({ name: 'branches' })
export class BranchEntity extends BaseTenantEntity {
  @Column({ name: 'code', type: 'varchar', length: 32 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'phone', type: 'varchar', length: 20, nullable: true })
  phone!: string | null;

  @Column({ name: 'email', type: 'varchar', length: 254, nullable: true })
  email!: string | null;

  @Column({ name: 'address', type: 'varchar', length: 300, nullable: true })
  address!: string | null;

  @Column({ name: 'city', type: 'varchar', length: 120, nullable: true })
  city!: string | null;

  @Column({ name: 'state', type: 'varchar', length: 120, nullable: true })
  state!: string | null;

  @Column({ name: 'timezone', type: 'varchar', length: 64, default: 'Asia/Kolkata' })
  timezone!: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary!: boolean;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}
