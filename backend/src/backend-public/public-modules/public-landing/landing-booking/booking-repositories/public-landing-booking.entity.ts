// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.public_bookings (Rules 39A, 58, 60, 66, 95, 100, 102).
// FLOW: PublicLandingBookingWriteRepository -> PublicLandingBookingEntity -> MASTER_DB.public_bookings.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

import {
  PublicBookingStatus,
  PublicBookingType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

/**
 * Platform-scoped lead/demo booking table stored in MASTER_DB (unauthenticated landing intake).
 * Authoritative table owner: backend-public/public-modules/public-landing/landing-booking (Rule 39A).
 */
@Entity({ name: 'public_bookings' })
export class PublicLandingBookingEntity extends BaseMasterEntity {
  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Sanitized visitor full name.' })
  name!: string;

  @Column({
    name: 'email',
    type: 'varchar',
    length: 254,
    comment: 'Normalized lowercase visitor email.',
  })
  email!: string;

  @Column({
    name: 'phone',
    type: 'varchar',
    length: 15,
    comment: 'Canonical 10-digit visitor phone number.',
  })
  phone!: string;

  @Column({
    name: 'booking_date',
    type: 'timestamptz',
    comment: 'Requested UTC booking timestamp (Rule 71).',
  })
  bookingDate!: Date;

  @Column({
    name: 'booking_type',
    type: 'enum',
    enum: PublicBookingType,
    enumName: 'public_bookings_type_enum',
    comment: 'Mapped booking category (wire: trial | membership | class).',
  })
  bookingType!: PublicBookingType;

  @Column({
    name: 'status',
    type: 'enum',
    enum: PublicBookingStatus,
    enumName: 'public_bookings_status_enum',
    default: PublicBookingStatus.NEW,
    comment: 'Follow-up lifecycle status.',
  })
  status!: PublicBookingStatus;
}
