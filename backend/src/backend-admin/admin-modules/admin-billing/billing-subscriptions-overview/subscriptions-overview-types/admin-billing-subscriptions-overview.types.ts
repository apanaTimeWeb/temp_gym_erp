// RESPONSIBILITY: Internal MASTER_DB row types and canonical API response types for billing-subscriptions-overview.
// FLOW: Repos -> Mappers -> Services/Orchestrator -> Controllers.

export type OverviewPlanTier = 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE';
export type OverviewBillingCycle = 'MONTHLY' | 'ANNUAL';
export type OverviewSubscriptionStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'EXPIRED' | 'CANCELLED';

export interface ActiveSubscriptionRawRow {
  readonly id: string;
  readonly plan_id: string;
  readonly plan_code: string;
  readonly plan_name: string;
  readonly status: OverviewSubscriptionStatus;
  readonly auto_renew: boolean;
  readonly starts_at: Date | string;
  readonly expires_at: Date | string;
  readonly currency: string;
  readonly billing_cycle: OverviewBillingCycle;
  readonly price_minor: string | number;
  readonly price_annual_minor: string | number;
  readonly member_limit: number;
  readonly max_staff: number;
  readonly db_limit_gb: string | number | null;
  readonly binary_limit_gb: string | number | null;
}

export interface LockedSubscriptionRow {
  readonly id: string;
  readonly auto_renew: boolean;
  readonly status: OverviewSubscriptionStatus;
}

export interface SubOverviewAuditEventInput {
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly oldValue: Record<string, unknown>;
  readonly newValue: Record<string, unknown>;
}

export type CurrentSubscriptionView = {
  readonly id: string;
  readonly planId: string;
  readonly planName: string;
  readonly tier: OverviewPlanTier;
  readonly monthlyPrice: number;
  readonly monthlyPriceMinor: string;
  readonly annualPrice: number;
  readonly annualPriceMinor: string;
  readonly currency: string;
  readonly billingCycle: OverviewBillingCycle;
  readonly status: OverviewSubscriptionStatus;
  readonly currentPeriodStart: string;
  readonly currentPeriodEnd: string;
  readonly nextBillingDate: string;
  readonly autoRenew: boolean;
  readonly gymCount: number;
  readonly memberLimit: number;
  readonly staffLimit: number;
  readonly storageGb: number;
};

export type SubscriptionKpisView = {
  readonly currentPlan: string;
  readonly monthlySpend: number;
  readonly monthlySpendMinor: string;
  readonly totalInvoices: number;
  readonly nextBillingAmount: number;
  readonly nextBillingAmountMinor: string;
  readonly currency: string;
  readonly daysUntilRenewal: number;
  readonly savedWithAnnual: number;
  readonly savedWithAnnualMinor: string;
};

export type CurrentSubscriptionResult = {
  readonly success: true;
  readonly message: string;
  readonly data: CurrentSubscriptionView;
  readonly requestId: string;
};

export type SubscriptionKpisResult = {
  readonly success: true;
  readonly message: string;
  readonly data: SubscriptionKpisView;
  readonly requestId: string;
};

export type ToggleAutoRenewResult = {
  readonly success: true;
  readonly message: string;
  readonly data: null;
  readonly requestId: string;
};
