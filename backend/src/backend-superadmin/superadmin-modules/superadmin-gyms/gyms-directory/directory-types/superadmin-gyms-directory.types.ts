// RESPONSIBILITY: Defines TypeScript contracts for superadmin gyms-directory records, stats, and payloads (Rule 115).
// FLOW: Entities/repos/mappers -> orchestrator -> controller wire responses matching frontend Zod schemas.

import type {
  GymAccessStatus,
  GymBillingCycle,
  GymSubscriptionState,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import type { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';

/** Sanitized tenant projection matching SuperadminGymsDirectoryTenantTypes & TenantSchema (zero secrets). */
export interface SuperadminGymWireRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly gymName: string;
  readonly tenantSlug: string;
  readonly databaseName: string;
  readonly databaseVersion: string;
  readonly ownerName: string;
  readonly ownerEmail: string;
  readonly adminEmail: string;
  readonly phone: string;
  readonly currency: string;
  readonly timezone: string;
  readonly billingCycle: GymBillingCycle;
  readonly accessStatus: GymAccessStatus;
  readonly subscriptionState: GymSubscriptionState;
  readonly provisioningStatus: TenantDbLifecycleStatus;
  readonly status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'EXPIRED' | 'CANCELLED';
  readonly plan: string;
  readonly memberCount: number;
  readonly monthlyRevenue: number;
  readonly city?: string;
  readonly state?: string;
  readonly address?: string;
  readonly postalCode?: string;
  readonly gstNumber?: string;
  readonly gstin?: string;
  readonly trialEndsAt?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** Plan dropdown option matching FE SuperadminGymsPlanOptionSchema 1:1. */
export interface SuperadminGymPlanOptionWire {
  readonly id: string;
  readonly name: string;
  readonly priceMonthly: number;
  readonly currency: string;
}

/** Aggregated stats payload matching GymStatsSchema 1:1. */
export interface SuperadminGymStatsPayload {
  readonly total: number;
  readonly active: number;
  readonly trial: number;
  readonly suspended: number;
  readonly cancelled: number;
}

/** Internal write input for inserting a new platform_gyms row. */
export interface CreatePlatformGymPersistenceInput {
  readonly code: string;
  readonly slug: string;
  readonly gymName: string;
  readonly dbName: string;
  readonly ownerName: string;
  readonly ownerEmail: string;
  readonly phone: string;
  readonly currency: string;
  readonly timezone: string;
  readonly billingCycle: GymBillingCycle;
  readonly accessStatus: GymAccessStatus;
  readonly subscriptionState: GymSubscriptionState;
  readonly provisioningStatus: TenantDbLifecycleStatus;
  readonly planLabel: string;
  readonly memberCount: number;
  readonly monthlyRevenueMinor: number;
  readonly city: string | null;
  readonly state: string | null;
  readonly address: string | null;
  readonly postalCode: string | null;
  readonly gstNumber: string | null;
  readonly aadhaarEncrypted: string | null;
  readonly trialEndsAt: Date | null;
}

/** Result wrapper carrying idempotency replay flag + HTTP status + response envelope. */
export interface IdempotentGymCommandResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: { success: true; message: string; data: T; requestId: string };
}
