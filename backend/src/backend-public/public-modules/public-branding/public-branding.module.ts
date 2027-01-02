// RESPONSIBILITY: Pure Domain Aggregator Module for public-branding (Domain Quarantine — Rule 0A.2).
// FLOW: BackendPublicModule imports PublicBrandingModule -> aggregates branding-resolver sub-module.

import { Module } from '@nestjs/common';

import { BrandingResolverModule } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver.module';

/** Pure aggregator module for the public-branding domain container. */
@Module({
  imports: [BrandingResolverModule],
})
export class PublicBrandingModule {}
