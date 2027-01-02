// RESPONSIBILITY: Standalone 8-state harness validating envelope invariants for member-account/account-overview (Rule 27 & Gate 8).
// FLOW: Executed by Jest or standalone verification scripts without live DB.

import { MEMBER_ACCOUNT_OVERVIEW_MOCK_CATALOG } from '@/backend-member/member-modules/member-account/account-overview/account-overview-tests/fixtures/member-account-overview.fixtures';

export type HarnessScenarioName = keyof typeof MEMBER_ACCOUNT_OVERVIEW_MOCK_CATALOG;

export function runMemberAccountOverviewHarness(): Record<HarnessScenarioName, boolean> {
  const results = {} as Record<HarnessScenarioName, boolean>;
  for (const [key, entry] of Object.entries(MEMBER_ACCOUNT_OVERVIEW_MOCK_CATALOG)) {
    const hasRequestId = typeof entry.body.requestId === 'string' && entry.body.requestId.length > 0;
    const envelopeValid = entry.body.success
      ? entry.body.data !== undefined
      : entry.body.data === null && typeof entry.body.errorCode === 'string';
    results[key as HarnessScenarioName] = hasRequestId && envelopeValid;
  }
  return results;
}
