// RESPONSIBILITY: Declares strict TypeScript wire contracts and raw PostgreSQL row shapes for billing-plans-management (Rule 70).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> FE SubscriptionPlanSchema / V1DataSchema 1:1.

import type {
  PLAN_SORT_FIELDS,
  PLAN_SORT_ORDERS,
  PLAN_STATUS_FILTERS,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';

export type PlanStatusFilter = (typeof PLAN_STATUS_FILTERS)[number];
export type PlanSortField = (typeof PLAN_SORT_FIELDS)[number];
export type PlanSortOrder = (typeof PLAN_SORT_ORDERS)[number];

/** Wire contract matching FE SubscriptionPlanSchema 1:1 (minor units for money). */
export interface PlanWireItem {
  id: string;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  maxMembers: number;
  maxStaff: number;
  dbLimitGb?: number;
  binaryLimitGb?: number;
  features: string[];
  activeTenants: number;
  isPublic: boolean;
  trialDays: number;
  setupFee: number;
  currency: string;
  maxBranches: number;
  isArchived: boolean;
}

/** Wire contract matching FE SuperadminBillingPlansV1DataSchema 1:1. */
export interface PlanBusinessControlsWirePayload {
  plans: Array<{
    name: string;
    monthly: number;
    currency: string;
    members: number;
    storage: number;
    branches: number;
  }>;
  versions: Array<{
    plan: string;
    version: string;
    effective: string;
    monthly: number;
    currency: string;
    change: string;
  }>;
  addons: Array<{
    name: string;
    price: number;
    currency: string;
  }>;
  migration: {
    from: string;
    to: string;
    tenants: number;
    monthlyChange: number;
    currency: string;
    limitConflicts: number;
  };
}

/** Raw SQL row returned from platform_saas_plans + aggregated activeTenants count. */
export interface RawPlatformPlanRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price_minor: string | number;
  price_annual_minor: string | number;
  setup_fee_minor: string | number;
  currency: string;
  member_limit: string | number;
  max_staff: string | number;
  branch_limit: string | number;
  db_limit_gb: string | number | null;
  binary_limit_gb: string | number | null;
  features_json: unknown;
  is_public: boolean;
  trial_days: string | number;
  version_number: string | number;
  is_active: boolean;
  active_tenants?: string | number | null;
  updated_at: Date | string;
}

/** Raw SQL row summarizing pending upgrade requests for business-controls.migration. */
export interface RawUpgradeMigrationRow {
  from_plan: string | null;
  to_plan: string;
  currency: string;
  tenants: string | number;
  monthly_change: string | number;
  limit_conflicts: string | number;
}

/** Normalized filter structure shared by repository count and select queries. */
export interface PlanListQueryFilters {
  search?: string;
  status?: PlanStatusFilter;
  sortBy: PlanSortField;
  order: PlanSortOrder;
}

/** Wire DTO for tenant-initiated SaaS plan upgrade requests. */
export interface UpgradeRequestWireItem {
  id: string;
  gymId: string;
  gymName: string;
  gymCode: string;
  currentPlanId: string | null;
  currentPlanName: string | null;
  requestedPlanId: string;
  requestedPlanName: string;
  requestedPlanPriceMinor: number;
  currency: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  note: string | null;
  decidedAt: string | null;
  createdAt: string;
}

/** Wire result returned after approving/rejecting an upgrade request. */
export interface UpgradeRequestDecisionResult {
  id: string;
  gymId: string;
  status: 'APPROVED' | 'REJECTED';
  subscriptionId: string | null;
  invoiceId: string | null;
  invoiceNumber: string | null;
  decidedAt: string;
  note: string | null;
}
