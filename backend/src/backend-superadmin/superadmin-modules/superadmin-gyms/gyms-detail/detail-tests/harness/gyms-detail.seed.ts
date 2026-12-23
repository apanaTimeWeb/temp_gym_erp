// RESPONSIBILITY: Standalone seed helper for gyms-detail unit tests (Rule 0G-B & Gate 8).
// FLOW: gyms-detail.harness.ts -> buildGymDetailRowSeed() -> deterministic SQL row fixtures.

import type {
  RawGymActivityRow,
  RawGymDetailRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Deterministic non-production DB row fixture for gyms-detail tests. */
export function buildGymDetailRowSeed(): { gym: RawGymDetailRow; activities: RawGymActivityRow[] } {
  return {
    gym: {
      id: '550e8400-e29b-41d4-a716-446655440510',
      gym_name: 'Iron Temple',
      access_status: 'ACTIVE',
      subscription_state: 'ACTIVE',
      owner_name: 'Aarav Mehta',
      owner_email: 'owner@irontemple.in',
      phone: '9876543210',
      created_at: new Date('2026-12-23T10:00:00.000Z'),
      address: 'Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      postal_code: '560034',
      gst_number: '29ABCDE1234F1Z5',
      trial_ends_at: null,
      member_count: 150,
      monthly_revenue_minor: 0,
      currency: 'INR',
      plan_label: 'PRO',
      schema_version: 'v1.0.0',
    },
    activities: [
      {
        event_type: 'PROVISIONED',
        to_value: 'REQUESTED',
        created_at: new Date('2026-12-23T10:00:00.000Z'),
      },
    ],
  };
}
