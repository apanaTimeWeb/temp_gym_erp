// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.branches (Rules 0G, 39A, 58, 71, 72, 109, 115).
// FLOW: admin-gyms/gyms-branches-directory -> BranchEntity -> TENANT_DB.branches.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/**
 * Authoritative gym branch persistence entity inside TENANT_DB.
 *
 * Intent: Models a single physical gym branch belonging to a tenant gym (`gym_id`, logical link to MASTER_DB.platform_gyms.id).
 * Edge Cases: Soft-deleted via `deleted_at`; `(gym_id, code)` is unique among active rows (`UQ_branches_gym_code_active`).
 * Side Effects: Persistence-layer schema only — never passed outside `branches-directory-repositories/` (Rule 89).
 * AI Notes: Single authoritative owner is `admin-gyms/gyms-branches-directory` (Rule 39A). No cross-DB FKs (Rule 39B).
 */
@Entity({ name: 'branches' })
export class BranchEntity extends BaseTenantEntity {
  @Column({
    name: 'code',
    type: 'varchar',
    length: 32,
    comment: 'Unique branch short code within the tenant gym (active rows only).',
  })
  code!: string;

  @Column({
    name: 'name',
    type: 'varchar',
    length: 120,
    comment: 'Human-readable branch display name.',
  })
  name!: string;

  @Column({
    name: 'gst_number',
    type: 'varchar',
    length: 20,
    nullable: true,
    comment: 'Optional GST / tax registration identifier for the branch.',
  })
  gstNumber!: string | null;

  @Column({
    name: 'phone',
    type: 'varchar',
    length: 20,
    nullable: true,
    comment: 'Branch front-desk contact phone number (masked in list responses and RAG projections, Rules 35 & 43).',
  })
  phone!: string | null;

  @Column({
    name: 'email',
    type: 'varchar',
    length: 254,
    nullable: true,
    comment: 'Branch contact email address (RFC 5321 max 254; masked in list responses and RAG projections).',
  })
  email!: string | null;

  @Column({
    name: 'address',
    type: 'varchar',
    length: 300,
    nullable: true,
    comment: 'Full postal street address for the branch.',
  })
  address!: string | null;

  @Column({
    name: 'city',
    type: 'varchar',
    length: 120,
    nullable: true,
    comment: 'City where the branch operates (used to derive response location).',
  })
  city!: string | null;

  @Column({
    name: 'state',
    type: 'varchar',
    length: 120,
    nullable: true,
    comment: 'State or province where the branch operates.',
  })
  state!: string | null;

  @Column({
    name: 'opening_time',
    type: 'varchar',
    length: 5,
    nullable: true,
    comment: 'Daily opening time in HH:MM (24-hour branch business timezone format).',
  })
  openingTime!: string | null;

  @Column({
    name: 'closing_time',
    type: 'varchar',
    length: 5,
    nullable: true,
    comment: 'Daily closing time in HH:MM (24-hour branch business timezone format).',
  })
  closingTime!: string | null;

  @Column({
    name: 'max_capacity',
    type: 'integer',
    nullable: true,
    comment: 'Optional maximum simultaneous member capacity on the branch floor (>= 0).',
  })
  maxCapacity!: number | null;

  @Column({
    name: 'timezone',
    type: 'varchar',
    length: 64,
    default: 'Asia/Kolkata',
    comment: 'IANA business timezone governing branch attendance days and P&L window cutoffs (Rules 71 & 124).',
  })
  timezone!: string;

  @Column({
    name: 'currency',
    type: 'varchar',
    length: 3,
    default: 'INR',
    comment: 'ISO-4217 3-letter currency code for branch financial aggregates (Rule 109).',
  })
  currency!: string;

  @Column({
    name: 'is_primary',
    type: 'boolean',
    default: false,
    comment: 'True when this row represents the tenant headquarters / primary branch.',
  })
  isPrimary!: boolean;

  @Column({
    name: 'is_active',
    type: 'boolean',
    default: true,
    comment: 'Operational status flag mapped to BranchStatus.ACTIVE or BranchStatus.INACTIVE.',
  })
  isActive!: boolean;
}
