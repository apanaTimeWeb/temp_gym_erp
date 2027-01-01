// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.members (Rules 0G, 39A, 53, 58, 72, 95).
// FLOW: admin-members/members-directory -> MemberEntity (single owner for admin/manager/trainer).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Member directory lifecycle statuses (Rule 95 canonical SCREAMING_SNAKE_CASE). */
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

  @Column({ name: 'address', type: 'varchar', length: 500, nullable: true })
  address!: string | null;

  @Column({ name: 'blood_group', type: 'varchar', length: 8, nullable: true })
  bloodGroup!: string | null;

  @Column({ name: 'aadhaar_encrypted', type: 'text', nullable: true })
  aadhaarEncrypted!: string | null;

  @Column({ name: 'medical_history', type: 'varchar', length: 1000, nullable: true })
  medicalHistory!: string | null;

  @Column({ name: 'emergency_contact_name', type: 'varchar', length: 120, nullable: true })
  emergencyContactName!: string | null;

  @Column({ name: 'emergency_contact_phone', type: 'varchar', length: 20, nullable: true })
  emergencyContactPhone!: string | null;

  @Column({ name: 'photo_url', type: 'varchar', length: 500, nullable: true })
  photoUrl!: string | null;

  @Column({ name: 'referral_source', type: 'varchar', length: 80, nullable: true })
  referralSource!: string | null;

  @Column({ name: 'added_by', type: 'uuid', nullable: true })
  addedBy!: string | null;
}
