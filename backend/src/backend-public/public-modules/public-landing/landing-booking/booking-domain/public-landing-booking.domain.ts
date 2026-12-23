// RESPONSIBILITY: Defines framework-free pure domain model for public landing bookings (Rule 89).
// FLOW: Mapper converts ORM entity <-> PublicLandingBookingDomainModel -> Services never touch TypeORM entities.

import type {
  PublicBookingStatus,
  PublicBookingType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

/**
 * Pure domain object representing a public landing booking inquiry (zero ORM decorators/imports).
 */
export interface PublicLandingBookingDomainModel {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly bookingDate: Date;
  readonly bookingType: PublicBookingType;
  readonly status: PublicBookingStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
