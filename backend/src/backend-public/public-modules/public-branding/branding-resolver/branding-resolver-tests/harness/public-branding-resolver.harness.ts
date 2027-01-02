// RESPONSIBILITY: Standalone 8-state harness validating envelope invariants for public-branding/branding-resolver.
// FLOW: Executed by Jest without live DB.

import { PUBLIC_BRANDING_MOCK_CATALOG } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-tests/fixtures/public-branding-resolver.fixtures';

export type HarnessScenarioName = keyof typeof PUBLIC_BRANDING_MOCK_CATALOG;

export function runPublicBrandingHarness(): Record<HarnessScenarioName, boolean> {
  const results = {} as Record<HarnessScenarioName, boolean>;
  for (const [key, entry] of Object.entries(PUBLIC_BRANDING_MOCK_CATALOG)) {
    const hasRequestId = typeof entry.body.requestId === 'string' && entry.body.requestId.length > 0;
    const envelopeValid = entry.body.success
      ? entry.body.data !== undefined
      : entry.body.data === null && typeof entry.body.errorCode === 'string';
    results[key as HarnessScenarioName] = hasRequestId && envelopeValid;
  }
  return results;
}
