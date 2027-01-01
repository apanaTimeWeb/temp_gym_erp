// RESPONSIBILITY: Translates between ORM entity, pure domain model, and lowercase wire booking enum (Rules 89 & 95).
// FLOW: Repository calls toDomain()/toWireType() -> Services stay decoupled from TypeORM annotations.

import {
  PublicBookingType,
  type PublicBookingWireType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

import type { PublicLandingBookingDomainModel } from '@/backend-public/public-modules/public-landing/landing-booking/booking-domain/public-landing-booking.domain';
import type { PublicLandingBookingEntity } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking.entity';

const WIRE_TO_DB_TYPE: Readonly<Record<PublicBookingWireType, PublicBookingType>> = {
  trial: PublicBookingType.TRIAL,
  membership: PublicBookingType.MEMBERSHIP,
  class: PublicBookingType.CLASS,
};

/**
 * Pure bidirectional mapper enforcing Rule 89 anti-persistence-leakage boundary.
 */
export class PublicLandingBookingMapper {
  /** Maps frontend lowercase wire booking type to SCREAMING_SNAKE_CASE DB enum. */
  static toDbBookingType(wireType: PublicBookingWireType): PublicBookingType {
    return WIRE_TO_DB_TYPE[wireType];
  }

  /** Converts ORM entity instance into framework-free domain model. */
  static toDomain(entity: PublicLandingBookingEntity): PublicLandingBookingDomainModel {
    return {
      id: entity.id,
      name: entity.name,
      email: entity.email,
      phone: entity.phone,
      bookingDate: entity.bookingDate,
      bookingType: entity.bookingType,
      status: entity.status,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
