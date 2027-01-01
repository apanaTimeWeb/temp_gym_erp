// RESPONSIBILITY: Standalone seed builder for team-management unit tests (Rule 0G-B & Gate 8).
// FLOW: team-management.harness.ts -> buildTeamOverviewSeed().

import type { SuperadminTeamResponsePayload } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-types/superadmin-team-management.types';

/** Deterministic non-production team overview payload strictly for Jest unit tests. */
export function buildTeamOverviewSeed(): SuperadminTeamResponsePayload {
  return {
    users: [
      {
        id: '550e8400-e29b-41d4-a716-446655440710',
        name: 'Platform Admin',
        email: 'ops@example.com',
        role: 'SUPERADMIN',
        status: 'ACTIVE',
        mfa: 'ENABLED',
        lastLogin: null,
      },
    ],
    roles: [{ name: 'Platform Superadmin', scope: 'MASTER_GLOBAL', permissions: 4 }],
    alerts: [
      {
        name: 'High API Error Rate',
        channel: 'EMAIL',
        threshold: '> 5% / 5m',
        enabled: true,
      },
    ],
  };
}
