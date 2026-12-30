// RESPONSIBILITY: Internal MASTER_DB/TENANT_DB row types and canonical API response contracts for billing-usage-analytics.
// FLOW: Repos -> Mappers -> Services/Orchestrator -> Controllers.

export type UsagePlanTier = 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE';

export interface UsageSubscriptionRawRow {
  readonly id: string;
  readonly plan_id: string;
  readonly plan_code: string;
  readonly plan_name: string;
  readonly price_minor: string | number;
  readonly currency: string;
  readonly expires_at: Date | string;
  readonly member_limit: number;
  readonly max_staff: number;
  readonly branch_limit: number;
  readonly db_limit_gb: string | number | null;
  readonly binary_limit_gb: string | number | null;
}

export interface UsageMeterRawRow {
  readonly metric_key: string;
  readonly metric_value: string | number;
  readonly period_date: string | Date;
}

export interface TenantResourceCounts {
  readonly activeMembers: number;
  readonly staffCount: number;
  readonly branchCount: number;
}

export interface UsageHistoryPointView {
  readonly date: string;
  readonly membersUsed: number;
  readonly storageUsedGb: number;
  readonly smsUsed: number;
}

export interface UsagePlanCatalogRawRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly price_minor: string | number;
  readonly currency: string;
  readonly billing_cycle: string;
  readonly member_limit: number;
  readonly max_staff: number;
  readonly branch_limit: number;
  readonly db_limit_gb: string | number | null;
  readonly binary_limit_gb: string | number | null;
}

export interface UsagePlanCatalogItemView {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly planTier: UsagePlanTier;
  readonly billingCycle: string;
  readonly priceMinor: number;
  readonly priceMinorString: string;
  readonly currency: string;
  readonly memberLimit: number;
  readonly staffLimit: number;
  readonly branchLimit: number;
  readonly storageLimitGb: number;
  readonly isCurrent: boolean;
}

export interface UsageAnalyticsView {
  readonly tenantId: string;
  readonly planId?: string;
  readonly planCode?: string;
  readonly planName: string;
  readonly planTier: UsagePlanTier;
  readonly billingCycleEnd: string;
  readonly monthlyPrice: number;
  readonly monthlyPriceMinor: string;
  readonly currency: string;
  readonly smsSent: number;
  readonly smsLimit: number;
  readonly databaseGb: number;
  readonly mediaGb: number;
  readonly storageLimitGb: number;
  readonly activeMembers: number;
  readonly memberLimit: number;
  readonly staffCount: number;
  readonly staffLimit: number;
  readonly branchCount: number;
  readonly branchLimit: number;
  readonly apiCallsToday: number;
  readonly apiCallsLimit: number;
  readonly usageHistory: UsageHistoryPointView[];
  readonly plans: UsagePlanCatalogItemView[];
}

export interface UsageUpgradeRequestView {
  readonly requestId: string;
  readonly planName: UsagePlanTier;
  readonly status: 'PENDING';
  readonly requestedAt: string;
}

export interface UsageAuditEventInput {
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly newValue: Record<string, unknown>;
}

export type UsageAnalyticsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: UsageAnalyticsView;
  readonly requestId: string;
};

export type UsageUpgradeRequestResult = {
  readonly success: true;
  readonly message: string;
  readonly data: UsageUpgradeRequestView;
  readonly requestId: string;
};
