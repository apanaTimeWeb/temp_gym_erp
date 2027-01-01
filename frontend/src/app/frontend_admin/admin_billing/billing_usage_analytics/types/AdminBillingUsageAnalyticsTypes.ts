// RESPONSIBILITY: TypeScript types for the Admin Usage & Subscription module.
// DATA FLOW: URL/API schema and module state → typed contracts → feature API/hooks/components/tests (admin_usage/usage_analytics/types/AdminBillingUsageAnalyticsTypes.ts)

export type AdminUsagePlanTierName = 'Starter' | 'Growth' | 'Pro' | 'Enterprise';

export interface AdminUsageHistoryPoint {
  date: string;
  membersUsed: number;
  storageUsedGb: number;
  smsUsed: number;
}

export interface AdminUsagePlanCatalogItem {
  id: string;
  code: string;
  name: string;
  planTier: AdminUsagePlanTierName;
  billingCycle: string;
  priceMinor: number;
  priceMinorString?: string;
  currency: string;
  memberLimit: number;
  staffLimit: number;
  branchLimit: number;
  storageLimitGb: number;
  isCurrent: boolean;
}

export interface AdminUsageData {
  tenantId: string;
  planId?: string;
  planCode?: string;
  planName: string;
  planTier: AdminUsagePlanTierName;
  billingCycleEnd: string;
  monthlyPrice: number;
  monthlyPriceMinor?: string;
  currency?: string;
  smsSent: number;
  smsLimit: number;
  databaseGb: number;
  mediaGb: number;
  storageLimitGb: number;
  activeMembers: number;
  memberLimit: number;
  staffCount: number;
  staffLimit: number;
  branchCount: number;
  branchLimit: number;
  apiCallsToday: number;
  apiCallsLimit: number;
  usageHistory: AdminUsageHistoryPoint[];
  plans?: AdminUsagePlanCatalogItem[];
}

export interface AdminUsageMetric {
  label: string;
  used: number;
  limit: number;
  unit: string;
  warningThreshold: number;
  criticalThreshold: number;
}

export interface AdminUsagePlanTier {
  id?: string;
  name: string;
  nameKey: string;
  displayName?: string;
  price: number;
  currency?: string;
  billingCycle?: string;
  features: readonly string[];
  featureLabels?: readonly string[];
  isCurrent: boolean;
}

export interface AdminUsagePlanCardProps {
  planTiers: readonly AdminUsagePlanTier[];
  currency?: string;
  onRequestUpgrade: (planName: string) => Promise<void>;
  pendingUpgradePlan: string | null;
}
