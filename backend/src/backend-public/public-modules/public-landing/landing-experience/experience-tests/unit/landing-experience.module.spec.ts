// RESPONSIBILITY: Smoke unit test ensuring UI-only LandingExperienceModule compiles cleanly offline (Gate 8).
// FLOW: Jest -> createLandingExperienceTestHarness() -> verifies module isolation.

import { createLandingExperienceTestHarness } from '@/backend-public/public-modules/public-landing/landing-experience/experience-tests/harness/landing-experience.harness';
import { buildLandingExperienceHarnessSeed } from '@/backend-public/public-modules/public-landing/landing-experience/experience-tests/harness/landing-experience.seed';
import { LandingExperienceModule } from '@/backend-public/public-modules/public-landing/landing-experience/landing-experience.module';

describe('LandingExperienceModule', () => {
  it('compiles cleanly in isolation with zero database tables or seed rows', async () => {
    const moduleRef = await createLandingExperienceTestHarness();
    expect(moduleRef.get(LandingExperienceModule)).toBeInstanceOf(LandingExperienceModule);
    expect(buildLandingExperienceHarnessSeed()).toHaveLength(0);
  });
});
