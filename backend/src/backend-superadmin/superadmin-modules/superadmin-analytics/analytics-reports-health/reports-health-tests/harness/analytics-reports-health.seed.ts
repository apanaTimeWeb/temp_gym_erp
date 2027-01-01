// RESPONSIBILITY: Deterministic seed blueprint for analytics-reports-health disposable DB tests (Rule 113).
// FLOW: Local PG verifier -> HEALTH_SEED_GYMS -> never imported in production.

/** Sample gym health blueprint used only inside isolated test databases. */
export interface HealthSeedDescriptor {
  readonly gymCode: string;
  readonly expectedPaymentHealth: 'GOOD' | 'AT_RISK' | 'OVERDUE';
}

/** Deterministic non-PII tenant health scenarios covering all 3 paymentHealth buckets. */
export const HEALTH_SEED_GYMS: readonly HealthSeedDescriptor[] = [
  { gymCode: 'HLT_GOOD', expectedPaymentHealth: 'GOOD' },
  { gymCode: 'HLT_RISK', expectedPaymentHealth: 'AT_RISK' },
  { gymCode: 'HLT_OVER', expectedPaymentHealth: 'OVERDUE' },
];
