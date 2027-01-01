// RESPONSIBILITY: Standalone NestJS testing harness for UI-only landing-experience module (Gate 8).
// FLOW: Jest tests -> createLandingExperienceTestHarness() -> confirms clean module compilation.

import { Test, type TestingModule } from '@nestjs/testing';

import { LandingExperienceModule } from '@/backend-public/public-modules/public-landing/landing-experience/landing-experience.module';

/** Compiles LandingExperienceModule in isolation with zero database or Redis dependencies. */
export async function createLandingExperienceTestHarness(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [LandingExperienceModule],
  }).compile();
}
