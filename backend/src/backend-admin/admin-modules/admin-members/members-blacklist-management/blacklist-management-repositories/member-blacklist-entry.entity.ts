// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.member_blacklist_entries (Rules 0G, 39A, 58, 95).
// FLOW: admin-members/members-blacklist-management -> MemberBlacklistEntryEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Canonical blacklist scope enum (Rule 95 SCREAMING_SNAKE_CASE). */
export enum BlacklistScope {
  GLOBAL = 'GLOBAL',
  SPECIFIC = 'SPECIFIC',
}

/** Immutable audit history entry persisted in member_blacklist_entries.history JSONB. */
export interface BlacklistHistoryRecord {
  readonly action: string;
  readonly actor: string;
  readonly timestamp: string;
  readonly note: string;
}

/** Records members barred from branch/gym access with scope, active flag, lift timestamp, and history. */
@Entity({ name: 'member_blacklist_entries' })
export class MemberBlacklistEntryEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'reason', type: 'varchar', length: 300 })
  reason!: string;

  @Column({ name: 'blacklisted_by_user_id', type: 'uuid', nullable: true })
  blacklistedByUserId!: string | null;

  @Column({ name: 'blacklisted_by_label', type: 'varchar', length: 120, nullable: true })
  blacklistedByLabel!: string | null;

  @Column({
    name: 'scope',
    type: 'enum',
    enum: BlacklistScope,
    enumName: 'mem_blacklist_scope_enum',
    default: BlacklistScope.SPECIFIC,
  })
  scope!: BlacklistScope;

  @Column({ name: 'assigned_branch_ids', type: 'jsonb', default: () => `'[]'::jsonb` })
  assignedBranchIds!: string[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'lifted_at', type: 'timestamptz', nullable: true })
  liftedAt!: Date | null;

  @Column({ name: 'history', type: 'jsonb', default: () => `'[]'::jsonb` })
  history!: BlacklistHistoryRecord[];
}
