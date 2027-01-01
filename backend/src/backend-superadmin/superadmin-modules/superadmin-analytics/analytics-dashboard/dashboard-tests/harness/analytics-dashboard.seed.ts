// RESPONSIBILITY: Deterministic seed descriptor for analytics-dashboard disposable DB tests (Rule 113).
// FLOW: Local PG verifier -> ANALYTICS_SEED_PLANS -> never imported in production.

/** Plan descriptor used to seed disposable MASTER_DB analytics proofs. */
export interface AnalyticsSeedPlan {
  readonly code: string;
  readonly name: string;
  readonly billingCycle: 'MONTHLY' | 'ANNUAL';
  readonly priceMinor: number;
}

/** Deterministic SaaS plan definitions covering monthly & annual normalization. */
export const ANALYTICS_SEED_PLANS: readonly AnalyticsSeedPlan[] = [
  { code: 'PRO_MONTHLY', name: 'Pro Monthly', billingCycle: 'MONTHLY', priceMinor: 100000 },
  { code: 'ENT_ANNUAL', name: 'Enterprise Annual', billingCycle: 'ANNUAL', priceMinor: 2400000 },
];
