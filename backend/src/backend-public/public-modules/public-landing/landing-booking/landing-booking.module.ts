// RESPONSIBILITY: NestJS autonomous sub-module definition for public-landing/landing-booking (Rule 0A.2).
// FLOW: PublicLandingModule imports LandingBookingModule -> registers controller, orchestrator, and repositories.

import { Module } from '@nestjs/common';

import { PublicLandingBookingCommandController } from '@/backend-public/public-modules/public-landing/landing-booking/booking-controllers/public-landing-booking-command.controller';
import { PublicLandingBookingReadRepository } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking-read.repository';
import { PublicLandingBookingWriteRepository } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking-write.repository';
import { PublicLandingBookingOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-booking/booking-services/public-landing-booking-orchestrator.service';

/**
 * Autonomous sub-module owning POST /api/v1/landing/bookings and MASTER_DB.public_bookings.
 * Zero sibling imports allowed (Rule 0A.2).
 */
@Module({
  controllers: [PublicLandingBookingCommandController],
  providers: [
    PublicLandingBookingOrchestratorService,
    PublicLandingBookingReadRepository,
    PublicLandingBookingWriteRepository,
  ],
  exports: [PublicLandingBookingOrchestratorService],
})
export class LandingBookingModule {}
