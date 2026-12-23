// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.public_contacts (Rules 39A, 58, 60, 66, 95, 102).
// FLOW: PublicLandingContactWriteRepository -> PublicLandingContactEntity -> MASTER_DB.public_contacts.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import { PublicContactStatus } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';

/**
 * Platform-scoped public contact inquiry table stored in MASTER_DB.
 * Authoritative owner: backend-public/public-modules/public-landing/landing-contact (Rule 39A).
 */
@Entity({ name: 'public_contacts' })
export class PublicLandingContactEntity extends BaseMasterEntity {
  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Sanitized sender full name.' })
  name!: string;

  @Column({
    name: 'email',
    type: 'varchar',
    length: 254,
    comment: 'Normalized lowercase sender email.',
  })
  email!: string;

  @Column({
    name: 'message',
    type: 'varchar',
    length: 2000,
    comment: 'Sanitized inquiry message body.',
  })
  message!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PublicContactStatus,
    enumName: 'public_contacts_status_enum',
    default: PublicContactStatus.NEW,
    comment: 'Triage status of inquiry.',
  })
  status!: PublicContactStatus;
}
