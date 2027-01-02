// RESPONSIBILITY: Standalone 8-state harness validating envelope invariants for auth-password-reset/password-reset-otp-recovery (Rule 27 & Gate 8).
// FLOW: Executed by Jest or standalone verification scripts without live DB/SMTP.

import { AUTH_PASSWORD_RESET_MOCK_CATALOG } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-tests/fixtures/auth-password-reset-otp-recovery.fixtures';

export type HarnessScenarioName = keyof typeof AUTH_PASSWORD_RESET_MOCK_CATALOG;

export function runAuthPasswordResetHarness(): Record<HarnessScenarioName, boolean> {
  const results = {} as Record<HarnessScenarioName, boolean>;
  for (const [key, entry] of Object.entries(AUTH_PASSWORD_RESET_MOCK_CATALOG)) {
    const hasRequestId = typeof entry.body.requestId === 'string' && entry.body.requestId.length > 0;
    const envelopeValid = entry.body.success
      ? entry.body.data !== undefined
      : entry.body.data === null && typeof entry.body.errorCode === 'string';
    results[key as HarnessScenarioName] = hasRequestId && envelopeValid;
  }
  return results;
}
