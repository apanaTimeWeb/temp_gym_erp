// RESPONSIBILITY: Maps the backend Tenant contract to the directory's view model. No I/O.

import type { SuperadminGymsPlanOption } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/superadmin_gyms_directory_plan.types';
import type { Tenant as ContractTenant } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/superadmin_gyms_directory.types';
import type {
  Plan,
  Tenant as DirectoryTenant,
  TenantSubscriptionState,
} from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/SuperadminGymsDirectoryTenantTypes';

const EMPTY_VALUE = '—';

function toSubscriptionState(status: ContractTenant['status']): TenantSubscriptionState {
  if (status === 'SUSPENDED') return 'CANCELLED';
  if (status === 'EXPIRED' || status === 'CANCELLED' || status === 'TRIAL') return status;
  return 'ACTIVE';
}

/**
 * @description Converts one backend tenant record into the directory view model.
 * @dependencies Pure function over the two typed shapes.
 * @edge-case Missing optional dates fall back to `createdAt`; missing code falls back to `id`.
 */
export function toDirectoryTenant(tenant: ContractTenant): DirectoryTenant {
  const lastStatusChangedAt = tenant.lastActiveAt ?? tenant.createdAt;
  return {
    id: tenant.id,
    code: tenant.code || tenant.id,
    gymName: tenant.name,
    ownerName: tenant.ownerName,
    ownerEmail: tenant.adminEmail,
    phone: tenant.phone,
    planId: tenant.plan,
    accessStatus: tenant.status === 'ACTIVE' || tenant.status === 'TRIAL' ? 'ACTIVE' : 'INACTIVE',
    subscriptionState: toSubscriptionState(tenant.status),
    planActivatedAt: tenant.createdAt,
    planExpiresAt: tenant.trialEndsAt ?? tenant.createdAt,
    lastStatusChangedAt,
    lastStatusChangedBy: EMPTY_VALUE,
    memberCount: tenant.memberCount,
    createdAt: tenant.createdAt,
    currency: tenant.currency,
    address: tenant.address,
    postalCode: tenant.postalCode,
    city: tenant.city,
    state: tenant.state,
    gstNumber: tenant.gstNumber ?? tenant.gstin,
    name: tenant.name,
    adminEmail: tenant.adminEmail,
    status: tenant.status,
    plan: tenant.plan,
    monthlyRevenue: tenant.monthlyRevenue,
    lastActiveAt: tenant.lastActiveAt ?? undefined,
  };
}

function minorUnitDivisor(currency?: string): number {
  const code = (currency || 'INR').toUpperCase();
  if (code === 'JPY' || code === 'KRW') return 1;
  if (code === 'BHD' || code === 'KWD' || code === 'OMR') return 1000;
  return 100;
}

/**
 * @description Converts one backend plan option into the directory plan shape (single minor -> major conversion).
 * @dependencies Pure function over the two typed shapes.
 * @edge-case The backend option carries no member limit, so it reports 0 (unknown).
 */
export function toDirectoryPlan(plan: SuperadminGymsPlanOption): Plan {
  return {
    id: plan.id,
    name: plan.name,
    price: plan.priceMonthly / minorUnitDivisor(plan.currency),
    memberLimit: 0,
    currency: plan.currency,
  };
}
