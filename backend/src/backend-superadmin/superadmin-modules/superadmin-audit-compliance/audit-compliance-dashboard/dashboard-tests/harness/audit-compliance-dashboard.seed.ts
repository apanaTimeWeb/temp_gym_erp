// RESPONSIBILITY: Deterministic seed blueprint for audit-compliance-dashboard disposable DB tests (Rule 113).
// FLOW: Local PG verifier -> COMPLIANCE_SEED_GYMS -> never imported in production.

/** Sample compliance blueprint used only inside isolated test databases. */
export interface ComplianceSeedDescriptor {
  readonly gymCode: string;
  readonly hasGst: boolean;
  readonly state: string | null;
}

/** Deterministic non-PII compliance scenarios. */
export const COMPLIANCE_SEED_GYMS: readonly ComplianceSeedDescriptor[] = [
  { gymCode: 'CMP_MH_OK', hasGst: true, state: 'Maharashtra' },
  { gymCode: 'CMP_KA_MISS', hasGst: false, state: 'Karnataka' },
  { gymCode: 'CMP_UNSPEC', hasGst: false, state: null },
];
