// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.members (Rules 0G, 39A, 58, 72, 95).
// FLOW: admin-members/members-directory -> MemberEntity (single owner for admin/manager/trainer).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Member directory lifecycle statuses. */
export enum MemberStatus {
  ACTIVE = 'ACTIVE',
  FROZEN = 'FROZEN',
  EXPIRED = 'EXPIRED',
  INACTIVE = 'INACTIVE',
  BLACKLISTED = 'BLACKLISTED',
}

/** Authoritative tenant member entity (cached minor-unit balance snapshots only — truth is ledger_entries). */
@Entity({ name: 'members' })
export class MemberEntity extends BaseBranchEntity {
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId!: string | null;

  @Column({ name: 'member_code', type: 'varchar', length: 32 })
  memberCode!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 120 })
  fullName!: string;

  @Column({ name: 'email', type: 'varchar', length: 254, nullable: true })
  email!: string | null;

  @Column({ name: 'phone', type: 'varchar', length: 20 })
  phone!: string;

  @Column({ name: 'gender', type: 'varchar', length: 24, nullable: true })
  gender!: string | null;

  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth!: string | null;

  @Column({ name: 'cached_due_minor', type: 'integer', default: 0 })
  cachedDueMinor!: number;

  @Column({ name: 'cached_paid_minor', type: 'integer', default: 0 })
  cachedPaidMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MemberStatus,
    enumName: 'members_status_enum',
    default: MemberStatus.ACTIVE,
  })
  status!: MemberStatus;

  @Column({ name: 'joined_date', type: 'date', nullable: true })
  joinedDate!: string | null;
}
