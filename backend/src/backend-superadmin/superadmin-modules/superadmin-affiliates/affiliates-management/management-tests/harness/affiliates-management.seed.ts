// RESPONSIBILITY: Deterministic seed fixture descriptor for affiliates-management disposable DB tests (Rule 113).
// FLOW: Integration harness / local PG verifier -> SUPERADMIN_AFFILIATES_SEED_PARTNERS -> never used in production.

import type { PlatformAffiliateStatus } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/platform-affiliate.entity';

/** Seed row blueprint for disposable MASTER_DB verification runs. */
export interface AffiliateSeedRow {
  readonly code: string;
  readonly name: string;
  readonly email: string;
  readonly currency: string;
  readonly commissionBps: number;
  readonly totalReferred: number;
  readonly referralCount: number;
  readonly commissionEarnedMinor: number;
  readonly pendingPayoutMinor: number;
  readonly status: PlatformAffiliateStatus;
}

/** Deterministic non-PII sample affiliate partners for isolated test databases. */
export const SUPERADMIN_AFFILIATES_SEED_PARTNERS: readonly AffiliateSeedRow[] = [
  {
    code: 'SEEDPARTNER1',
    name: 'Seed Fitness Collective',
    email: 'seed1@example.test',
    currency: 'INR',
    commissionBps: 1000,
    totalReferred: 5,
    referralCount: 10,
    commissionEarnedMinor: 250000,
    pendingPayoutMinor: 75000,
    status: 'ACTIVE' as PlatformAffiliateStatus,
  },
  {
    code: 'SEEDPARTNER2',
    name: 'Seed Wellness Hub',
    email: 'seed2@example.test',
    currency: 'INR',
    commissionBps: 1500,
    totalReferred: 2,
    referralCount: 8,
    commissionEarnedMinor: 90000,
    pendingPayoutMinor: 0,
    status: 'INACTIVE' as PlatformAffiliateStatus,
  },
];
