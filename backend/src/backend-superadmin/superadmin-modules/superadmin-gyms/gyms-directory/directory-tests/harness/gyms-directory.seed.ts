// RESPONSIBILITY: Standalone harness seed builder for gyms-directory unit tests (Rule 0G-B & Gate 8).
// FLOW: gyms-directory.harness.ts -> buildGymDomainSeed() -> deterministic in-memory gym domain object.

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';

import {
  GymAccessStatus,
  GymBillingCycle,
  GymSubscriptionState,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import { SuperadminGymDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-domain/superadmin-gym.domain';

/** Deterministic non-production domain fixture for isolated Jest tests. */
export function buildGymDomainSeed(
  provisioningStatus: TenantDbLifecycleStatus = TenantDbLifecycleStatus.REQUESTED,
): SuperadminGymDomain {
  const now = new Date('2026-12-23T10:00:00.000Z');
  return new SuperadminGymDomain(
    '550e8400-e29b-41d4-a716-446655440510',
    'GYM-TEST0001',
    'iron-temple',
    'Iron Temple',
    'tenant_iron_temple',
    'Aarav Mehta',
    'owner@irontemple.in',
    '9876543210',
    'INR',
    'Asia/Kolkata',
    GymBillingCycle.MONTHLY,
    GymAccessStatus.ACTIVE,
    GymSubscriptionState.TRIAL,
    provisioningStatus,
    'v1.0.0',
    'TRIAL',
    120,
    0,
    'Bengaluru',
    'Karnataka',
    null,
    null,
    null,
    new Date('2027-01-06T10:00:00.000Z'),
    now,
    now,
  );
}
