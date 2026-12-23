// RESPONSIBILITY: Defines local TypeScript interfaces for landing-booking input/output contracts (Rule 4).
// FLOW: DTO -> Mapper -> Service -> Repository -> DomainModel -> Response DTO.

import type {
  PublicBookingStatus,
  PublicBookingType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

/** Internal repository creation input detached from HTTP DTOs (Rule 99). */
export interface PublicLandingBookingCreateInput {
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly bookingDate: Date;
  readonly bookingType: PublicBookingType;
  readonly status: PublicBookingStatus;
}

/** Filter parameters for internal admin/RAG read projections. */
export interface PublicLandingBookingFilterInput {
  readonly page: number;
  readonly limit: number;
  readonly status?: PublicBookingStatus;
}
