// RESPONSIBILITY: Deterministic seed blueprint for analytics-reports-cancellations disposable DB tests (Rule 113).
// FLOW: Local PG verifier -> CANCELLATIONS_SEED_EVENTS -> never imported in production.

/** Sample cancellation event blueprint used only inside isolated test databases. */
export interface CancellationSeedDescriptor {
  readonly gymCode: string;
  readonly reason: string | null;
  readonly billingCycle: 'MONTHLY' | 'ANNUAL';
}

/** Deterministic non-PII cancellation test scenarios. */
export const CANCELLATIONS_SEED_EVENTS: readonly CancellationSeedDescriptor[] = [
  { gymCode: 'CAN_ONE', reason: 'Budget change', billingCycle: 'ANNUAL' },
  { gymCode: 'CAN_TWO', reason: null, billingCycle: 'MONTHLY' },
];
