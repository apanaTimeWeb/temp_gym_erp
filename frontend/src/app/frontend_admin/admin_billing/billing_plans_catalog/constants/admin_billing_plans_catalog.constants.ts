// RESPONSIBILITY: Canonical feature-owned static constants and business UI configuration for this Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_billing/billing_plans_catalog/constants/admin_billing_plans_catalog.constants.ts)

import type { PlanFormValues } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/types/AdminBillingPlansCatalogTypes';

export const TIERS = ['Bronze', 'Silver', 'Gold'] as const;

export const EMPTY_PLAN_FORM: PlanFormValues = {
  name: '',
  tier: 'Gold',
  price1Month: '',
  price3Month: '',
  price6Month: '',
  price12Month: '',
  priceCustom: '',
  features: '',
  freezeAllowed: false,
  joiningFee: '',
  ptSessionsIncluded: '',
  taxRate: '',
};

export const PLANS_ITEMS_PER_PAGE = 10;
