// RESPONSIBILITY: Autonomous NestJS sub-module for public-branding/branding-resolver (Rules 0A.2, 0E).
// FLOW: PublicBrandingModule imports BrandingResolverModule.

import { Module } from '@nestjs/common';

import { PublicBrandingResolverQueryController } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-controllers/public-branding-resolver-query.controller';
import { PublicBrandingResolverReadRepository } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-repositories/public-branding-resolver-read.repository';
import { PublicBrandingResolverQueryService } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-services/public-branding-resolver-query.service';

/** Autonomous sub-module owning public white-label custom-domain branding lookup. */
@Module({
  controllers: [PublicBrandingResolverQueryController],
  providers: [PublicBrandingResolverReadRepository, PublicBrandingResolverQueryService],
})
export class BrandingResolverModule {}
