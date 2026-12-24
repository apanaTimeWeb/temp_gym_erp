// RESPONSIBILITY: Transactional, idempotent disposable-DB seed helper for members-blacklist-management (zero prod execution).
// FLOW: Disposable PG runner -> seedBlacklistFixture() -> repeat-safe synthetic record scoped to test gymId.

import type { EntityManager } from 'typeorm';

export interface BlacklistSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly reason: string;
  readonly scope: 'GLOBAL' | 'SPECIFIC';
  readonly assignedBranchIds: readonly string[];
  readonly isActive: boolean;
}

/** Inserts one blacklist entry idempotently for disposable PostgreSQL verification. */
export async function seedBlacklistFixture(
  manager: EntityManager,
  input: BlacklistSeedInput,
): Promise<void> {
  const liftedAt = input.isActive ? null : new Date();
  await manager.query(
    `INSERT INTO "member_blacklist_entries" (
       "id", "gym_id", "branch_id", "member_id", "reason", "blacklisted_by_label",
       "scope", "assigned_branch_ids", "is_active", "lifted_at", "history"
     )
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, 'ADMIN', $6::"mem_blacklist_scope_enum", $7::jsonb, $8::boolean, $9::timestamptz, '[]'::jsonb)
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId,
      input.memberId,
      input.reason,
      input.scope,
      JSON.stringify(input.assignedBranchIds),
      input.isActive,
      liftedAt,
    ],
  );
}
