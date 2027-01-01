// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.trainer_profiles extension table (Rules 0G, 39A, 39B, 58, 60, 66, 100).
// FLOW: personal-profile repositories -> TrainerProfileEntity -> TENANT_DB.trainer_profiles (staff stays owned by admin-hr).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/**
 * Stores trainer-owned coaching biography, specializations, languages, avatar URL, and payout holder label
 * linked via same-DB FK (FK_trainer_profiles_staff_st_id) to TENANT_DB.staff without competing DDL (Rule 39A).
 */
@Entity({ name: 'trainer_profiles' })
export class TrainerProfileEntity extends BaseTenantEntity {
  @Column({
    name: 'staff_id',
    type: 'uuid',
    comment: 'Same-DB physical FK referencing TENANT_DB.staff.id (ON DELETE RESTRICT).',
  })
  staffId!: string;

  @Column({
    name: 'specialization',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    comment: 'Selected trainer specialization labels (max 10 items).',
  })
  specialization!: string[];

  @Column({
    name: 'bio',
    type: 'varchar',
    length: 500,
    nullable: true,
    comment: 'Sanitized trainer professional biography (max 500 chars).',
  })
  bio!: string | null;

  @Column({
    name: 'experience_years',
    type: 'integer',
    nullable: true,
    comment: 'Whole years of coaching experience (CHK 0..50).',
  })
  experienceYears!: number | null;

  @Column({
    name: 'profile_photo_url',
    type: 'varchar',
    length: 512,
    nullable: true,
    comment: 'Validated http(s) avatar image URL.',
  })
  profilePhotoUrl!: string | null;

  @Column({
    name: 'languages_spoken',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    comment: 'Languages spoken by the trainer.',
  })
  languagesSpoken!: string[];

  @Column({
    name: 'account_holder_name',
    type: 'varchar',
    length: 100,
    nullable: true,
    comment: 'Payout bank account holder name.',
  })
  accountHolderName!: string | null;

  @Column({
    name: 'emergency_contact_relation',
    type: 'varchar',
    length: 60,
    nullable: true,
    comment: 'Relationship label paired with staff emergency contact name/phone.',
  })
  emergencyContactRelation!: string | null;
}
