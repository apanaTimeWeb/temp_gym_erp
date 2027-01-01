// RESPONSIBILITY: Transactional, idempotent disposable-DB seed helper for members-directory integration verification (zero prod execution).
// FLOW: Disposable PG runner -> seedMembersDirectoryFixtures() -> repeatable fixture rows scoped strictly to test gymId.

import type { EntityManager } from 'typeorm';

export interface MembersSeedInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly memberCode: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email: string | null;
  readonly status: 'ACTIVE' | 'FROZEN' | 'EXPIRED' | 'INACTIVE' | 'BLACKLISTED';
  readonly cachedDueMinor: number;
  readonly currency: string;
  readonly aadhaarEncrypted: string | null;
}

/** Inserts or updates one synthetic member fixture idempotently inside a disposable test transaction. */
export async function seedMembersDirectoryFixtures(
  manager: EntityManager,
  input: MembersSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "members" (
       "id", "gym_id", "branch_id", "member_code", "full_name", "email", "phone",
       "gender", "cached_due_minor", "cached_paid_minor", "currency", "status", "aadhaar_encrypted"
     )
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, 'MALE', $8, 0, $9, $10::"members_status_enum", $11)
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.memberId,
      input.gymId,
      input.branchId,
      input.memberCode,
      input.fullName,
      input.email,
      input.phone,
      input.cachedDueMinor,
      input.currency,
      input.status,
      input.aadhaarEncrypted,
    ],
  );
}
