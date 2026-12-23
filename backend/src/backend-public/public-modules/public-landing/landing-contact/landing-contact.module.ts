// RESPONSIBILITY: NestJS autonomous sub-module definition for public-landing/landing-contact (Rule 0A.2).
// FLOW: PublicLandingModule imports LandingContactModule -> registers controller, orchestrator, and repositories.

import { Module } from '@nestjs/common';

import { PublicLandingContactCommandController } from '@/backend-public/public-modules/public-landing/landing-contact/contact-controllers/public-landing-contact-command.controller';
import { PublicLandingContactReadRepository } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact-read.repository';
import { PublicLandingContactWriteRepository } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact-write.repository';
import { PublicLandingContactOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-contact/contact-services/public-landing-contact-orchestrator.service';

/** Autonomous sub-module owning POST /api/v1/landing/contact and MASTER_DB.public_contacts. */
@Module({
  controllers: [PublicLandingContactCommandController],
  providers: [
    PublicLandingContactOrchestratorService,
    PublicLandingContactReadRepository,
    PublicLandingContactWriteRepository,
  ],
  exports: [PublicLandingContactOrchestratorService],
})
export class LandingContactModule {}
