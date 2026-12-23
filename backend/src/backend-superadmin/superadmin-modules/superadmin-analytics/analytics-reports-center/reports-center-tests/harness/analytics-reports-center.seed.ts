// RESPONSIBILITY: Deterministic seed blueprint for analytics-reports-center disposable DB tests (Rule 113).
// FLOW: Local PG verifier -> REPORTS_CENTER_SEED_SUBS -> never imported in production.

/** Sample subscription blueprint used only inside isolated test databases. */
export interface RevenueSeedDescriptor {
  readonly gymCode: string;
  readonly billingCycle: 'MONTHLY' | 'ANNUAL';
  readonly status: 'ACTIVE' | 'CANCELLED' | 'TRIAL';
  readonly amountMinor: number;
}

/** Deterministic non-PII revenue report test scenarios. */
export const REPORTS_CENTER_SEED_SUBS: readonly RevenueSeedDescriptor[] = [
  { gymCode: 'REV_ACT_MO', billingCycle: 'MONTHLY', status: 'ACTIVE', amountMinor: 100000 },
  { gymCode: 'REV_ACT_YR', billingCycle: 'ANNUAL', status: 'ACTIVE', amountMinor: 2400000 },
  { gymCode: 'REV_CAN_MO', billingCycle: 'MONTHLY', status: 'CANCELLED', amountMinor: 150000 },
  { gymCode: 'REV_TRIAL', billingCycle: 'MONTHLY', status: 'TRIAL', amountMinor: 50000 },
];
