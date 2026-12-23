// RESPONSIBILITY: Pure Domain Aggregator Module for public-landing (Domain Quarantine — zero business logic here, Rule 0A.2).
// FLOW: BackendPublicModule imports PublicLandingModule -> aggregates all 3 autonomous sub-modules.

import { Module } from '@nestjs/common';

import { LandingBookingModule } from '@/backend-public/public-modules/public-landing/landing-booking/landing-booking.module';
import { LandingContactModule } from '@/backend-public/public-modules/public-landing/landing-contact/landing-contact.module';
import { LandingExperienceModule } from '@/backend-public/public-modules/public-landing/landing-experience/landing-experience.module';

/** Pure aggregator module for the public-landing domain container. */
@Module({
  imports: [LandingBookingModule, LandingContactModule, LandingExperienceModule],
  exports: [LandingBookingModule, LandingContactModule, LandingExperienceModule],
})
export class PublicLandingModule {}
