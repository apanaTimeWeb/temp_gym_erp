// RESPONSIBILITY: Pure mappers projecting MASTER_DB plan rows to FE SubscriptionPlanSchema and V1 business-controls contracts (Rules 70, 122).
// FLOW: QueryService/Orchestrator -> mapPlanRowToWire / mapBusinessControlsToWire -> HTTP response.

import { SUPERADMIN_PLANS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';
import {
  parseFeaturesArray,
  toOptionalFiniteNumber,
  toSafeInteger,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-domain/superadmin-billing-plans-management.domain';

import type {
  PlanBusinessControlsWirePayload,
  PlanWireItem,
  RawPlatformPlanRow,
  RawUpgradeMigrationRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';

function toIsoDate(value: Date | string): string {
  const dt = value instanceof Date ? value : new Date(value);
  return dt.toISOString().slice(0, 10);
}

/** Projects a platform_saas_plans row into FE SubscriptionPlanSchema (omits null numeric limits). */
export function mapPlanRowToWire(row: RawPlatformPlanRow): PlanWireItem {
  const dbLimit = toOptionalFiniteNumber(row.db_limit_gb);
  const binLimit = toOptionalFiniteNumber(row.binary_limit_gb);

  const wire: PlanWireItem = {
    id: row.id,
    name: row.name,
    priceMonthly: toSafeInteger(row.price_minor, 'plan.price_minor'),
    priceAnnual: toSafeInteger(row.price_annual_minor, 'plan.price_annual_minor'),
    maxMembers: toSafeInteger(row.member_limit, 'plan.member_limit'),
    maxStaff: toSafeInteger(row.max_staff, 'plan.max_staff'),
    features: parseFeaturesArray(row.features_json),
    activeTenants: Math.max(0, toSafeInteger(row.active_tenants ?? 0, 'plan.active_tenants')),
    isPublic: Boolean(row.is_public),
    trialDays: Math.max(0, toSafeInteger(row.trial_days, 'plan.trial_days')),
    setupFee: toSafeInteger(row.setup_fee_minor, 'plan.setup_fee_minor'),
    currency: row.currency.toUpperCase(),
    maxBranches: Math.max(1, toSafeInteger(row.branch_limit, 'plan.branch_limit')),
    isArchived: !row.is_active,
  };
  if (dbLimit !== undefined) wire.dbLimitGb = dbLimit;
  if (binLimit !== undefined) wire.binaryLimitGb = binLimit;
  return wire;
}

/** Projects real active plans and pending upgrade requests into business-controls payload (zero fake add-ons). */
export function mapBusinessControlsToWire(input: {
  plans: readonly RawPlatformPlanRow[];
  migration: RawUpgradeMigrationRow | undefined;
}): PlanBusinessControlsWirePayload {
  const activePlans = input.plans.filter((p) => p.is_active);
  return {
    plans: activePlans.map((p) => ({
      name: p.name,
      monthly: toSafeInteger(p.price_minor, 'controls.price_minor'),
      currency: p.currency.toUpperCase(),
      members: toSafeInteger(p.member_limit, 'controls.member_limit'),
      storage: Math.round(
        (toOptionalFiniteNumber(p.db_limit_gb) ?? 0) +
          (toOptionalFiniteNumber(p.binary_limit_gb) ?? 0),
      ),
      branches: toSafeInteger(p.branch_limit, 'controls.branch_limit'),
    })),
    versions: input.plans.map((p) => ({
      plan: p.name,
      version: `v${Math.max(1, toSafeInteger(p.version_number, 'controls.version_number'))}`,
      effective: toIsoDate(p.updated_at),
      monthly: toSafeInteger(p.price_minor, 'controls.version_price_minor'),
      currency: p.currency.toUpperCase(),
      change: p.description?.trim() || 'Catalog configuration',
    })),
    addons: [],
    migration: input.migration
      ? {
          from: input.migration.from_plan?.trim() || 'Unassigned',
          to: input.migration.to_plan.trim(),
          tenants: toSafeInteger(input.migration.tenants, 'controls.migration_tenants'),
          monthlyChange: toSafeInteger(
            input.migration.monthly_change,
            'controls.migration_monthly_change',
          ),
          currency: input.migration.currency.toUpperCase(),
          limitConflicts: toSafeInteger(
            input.migration.limit_conflicts,
            'controls.migration_limit_conflicts',
          ),
        }
      : {
          from: 'None',
          to: 'None',
          tenants: 0,
          monthlyChange: 0,
          currency: SUPERADMIN_PLANS_LIMITS.DEFAULT_CURRENCY,
          limitConflicts: 0,
        },
  };
}
