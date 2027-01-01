// RESPONSIBILITY: Deterministic idempotent seed descriptor for gyms-branches-directory disposable DB tests (Rules 0G-B, 55, 113).
// FLOW: Local PG verifier / test harness -> seedGymsBranchesDirectoryFixtures() -> never imported in production.

import { BranchEntity } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/branch.entity';

import type { DataSource } from 'typeorm';

/** Deterministic branch seed descriptor with realistic business metadata. */
export interface BranchSeedDescriptor {
  readonly id: string;
  readonly gymId: string;
  readonly code: string;
  readonly name: string;
  readonly gstNumber: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly address: string | null;
  readonly city: string;
  readonly state: string;
  readonly openingTime: string;
  readonly closingTime: string;
  readonly maxCapacity: number;
  readonly timezone: string;
  readonly currency: string;
  readonly isPrimary: boolean;
  readonly isActive: boolean;
}

/** Deterministic two-branch seed set for Gym A (isolated disposable tests only). */
export const GYMS_BRANCHES_SEED_DATA: readonly BranchSeedDescriptor[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    gymId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    code: 'AE01',
    name: 'Andheri East',
    gstNumber: '27ABCDE1234F1Z1',
    phone: '+919876543210',
    email: 'andheri@example.com',
    address: 'Andheri East, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    openingTime: '06:00',
    closingTime: '22:00',
    maxCapacity: 600,
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    isPrimary: true,
    isActive: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111112',
    gymId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    code: 'TH02',
    name: 'Thane West',
    gstNumber: '27ABCDE1234F1Z2',
    phone: '+919876554321',
    email: 'thane@example.com',
    address: 'Thane West, Thane',
    city: 'Thane',
    state: 'Maharashtra',
    openingTime: '06:30',
    closingTime: '21:30',
    maxCapacity: 260,
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    isPrimary: false,
    isActive: false,
  },
];

/**
 * Idempotently seeds deterministic branches inside a single transaction (Rule 0G-B).
 * Safe to invoke repeatedly without duplicating rows.
 */
export async function seedGymsBranchesDirectoryFixtures(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const repo = manager.getRepository(BranchEntity);
    for (const row of GYMS_BRANCHES_SEED_DATA) {
      const existing = await repo.findOne({ where: { id: row.id } });
      if (!existing) {
        await repo.insert({ ...row, branchId: null });
      }
    }
  });
}
