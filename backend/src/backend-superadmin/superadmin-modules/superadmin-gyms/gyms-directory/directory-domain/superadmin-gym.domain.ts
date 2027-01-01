// RESPONSIBILITY: Pure domain model encapsulating gym status & Rule 39 provisioning transition invariants (Rule 78).
// FLOW: Mapper -> SuperadminGymDomain -> orchestrator business rules (zero NestJS/TypeORM imports).

import {
  ALLOWED_PROVISIONING_TRANSITIONS,
  GymAccessStatus,
  GymBillingCycle,
  GymSubscriptionState,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';

import type { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';

/** Pure domain aggregate for a platform gym tenant. */
export class SuperadminGymDomain {
  constructor(
    public readonly id: string,
    public readonly code: string,
    public readonly slug: string,
    public readonly gymName: string,
    public readonly dbName: string,
    public readonly ownerName: string,
    public readonly ownerEmail: string,
    public readonly phone: string,
    public readonly currency: string,
    public readonly timezone: string,
    public readonly billingCycle: GymBillingCycle,
    public readonly accessStatus: GymAccessStatus,
    public readonly subscriptionState: GymSubscriptionState,
    public readonly provisioningStatus: TenantDbLifecycleStatus,
    public readonly schemaVersion: string,
    public readonly planLabel: string,
    public readonly memberCount: number,
    public readonly monthlyRevenueMinor: number,
    public readonly city: string | null,
    public readonly state: string | null,
    public readonly address: string | null,
    public readonly postalCode: string | null,
    public readonly gstNumber: string | null,
    public readonly trialEndsAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  /** Verifies Rule 39 transition eligibility before mutating database state. */
  canTransitionProvisioningTo(target: TenantDbLifecycleStatus): boolean {
    return ALLOWED_PROVISIONING_TRANSITIONS[this.provisioningStatus].includes(target);
  }

  /** Computes combined UI status label while preserving explicit DB axes. */
  deriveWireStatus(): 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'EXPIRED' | 'CANCELLED' {
    if (this.accessStatus === GymAccessStatus.INACTIVE) {
      return 'SUSPENDED';
    }
    return this.subscriptionState;
  }
}
