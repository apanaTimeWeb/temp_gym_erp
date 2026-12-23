// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.member_blacklist_entries (Rules 0G, 39A, 58).
// FLOW: admin-members/members-blacklist-management -> MemberBlacklistEntryEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Records members barred from branch access with explicit reason and lift timestamp. */
@Entity({ name: 'member_blacklist_entries' })
export class MemberBlacklistEntryEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'reason', type: 'varchar', length: 300 })
  reason!: string;

  @Column({ name: 'blacklisted_by_user_id', type: 'uuid', nullable: true })
  blacklistedByUserId!: string | null;

  @Column({ name: 'lifted_at', type: 'timestamptz', nullable: true })
  liftedAt!: Date | null;
}
