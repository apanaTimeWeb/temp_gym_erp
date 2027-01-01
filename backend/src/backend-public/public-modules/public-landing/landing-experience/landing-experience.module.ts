// RESPONSIBILITY: NestJS autonomous sub-module definition for public-landing/landing-experience (zero write APIs / no DB aggregate).
// FLOW: PublicLandingModule imports LandingExperienceModule -> preserves 1:1 frontend isomorphism (Rule 0A.2 & 38).

import { Module } from '@nestjs/common';

/**
 * Mirrors frontend_public/public_landing/landing_experience (static marketing page, BMI, mailto newsletter).
 * No backend write endpoint or DB table exists in the verified contract (public_landing_experience_features.md §4 & §17).
 */
@Module({})
export class LandingExperienceModule {}
