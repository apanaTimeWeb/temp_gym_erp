// RESPONSIBILITY: Root role container module composing PublicCoreModule and public-modules (Rule 2).
// FLOW: AppModule imports BackendPublicModule -> mounts all verified public landing endpoints.

import { Module } from '@nestjs/common';

import { PublicCoreModule } from '@/backend-public/public-core/public-core.module';
import { PublicBrandingModule } from '@/backend-public/public-modules/public-branding/public-branding.module';
import { PublicLandingModule } from '@/backend-public/public-modules/public-landing/public-landing.module';

/** Role module for backend-public. */
@Module({
  imports: [PublicCoreModule, PublicLandingModule, PublicBrandingModule],
})
export class BackendPublicModule {}
