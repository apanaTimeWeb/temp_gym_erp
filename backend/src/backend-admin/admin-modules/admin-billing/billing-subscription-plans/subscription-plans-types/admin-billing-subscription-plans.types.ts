// RESPONSIBILITY: Internal MASTER_DB row types and canonical response types for billing-subscription-plans (Rules 72, 95, 109).
// FLOW: Repos -> Mappers -> Services/Orchestrator -> Controllers.

export type SaasPlanTier = 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE';

export interface SaasPlanCatalogRawRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly price_minor: string | number;
  readonly price_annual_minor: string | number;
  readonly setup_fee_minor: string | number;
  readonly currency: string;
  readonly billing_cycle: 'MONTHLY' | 'ANNUAL';
  readonly branch_limit: number;
  readonly member_limit: number;
  readonly max_staff: number;
  readonly db_limit_gb: string | number | null;
  readonly binary_limit_gb: string | number | null;
  readonly features_json: string[] | null;
}

export interface SaasPlanView {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly tier: SaasPlanTier;
  readonly monthlyPrice: number;
  readonly monthlyPriceMinor: string;
  readonly annualPrice: number;
  readonly annualPriceMinor: string;
  readonly setupFeeMinor: string;
  readonly currency: string;
  readonly billingCycle: 'MONTHLY' | 'ANNUAL';
  readonly gymLimit: number;
  readonly memberLimit: number;
  readonly staffLimit: number;
  readonly storageGb: number;
  readonly features: string[];
  readonly isPopular: boolean;
  readonly isCurrent: boolean;
}

export interface SaasPlanAuditEventInput {
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly newValue: Record<string, unknown>;
}

export type SaasPlansListResult = {
  readonly success: true;
  readonly message: string;
  readonly data: SaasPlanView[];
  readonly requestId: string;
};

export type SaasPlanUpgradeResult = {
  readonly success: true;
  readonly message: string;
  readonly data: null;
  readonly requestId: string;
};
