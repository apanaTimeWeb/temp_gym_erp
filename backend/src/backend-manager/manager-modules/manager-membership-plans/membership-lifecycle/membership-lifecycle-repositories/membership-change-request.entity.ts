// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.membership_change_requests (Rules 0G, 39A, 39B, 58, 95).
// FLOW: manager-membership-plans/membership-lifecycle -> MembershipChangeRequestEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Approval workflow statuses for subscription/plan change requests. */
export enum MembershipChangeRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

/** Tracks manager plan-level or subscription change requests awaiting admin approval. */
@Entity({ name: 'membership_change_requests' })
export class MembershipChangeRequestEntity extends BaseBranchEntity {
  @Column({
    name: 'subscription_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional same-DB FK to member_subscriptions(id); NULL for plan-level manager requests.',
  })
  subscriptionId!: string | null;

  @Column({
    name: 'requested_plan_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional same-DB FK to membership_plans(id).',
  })
  requestedPlanId!: string | null;

  @Column({
    name: 'request_type',
    type: 'varchar',
    length: 40,
    comment: 'Workflow request kind (e.g. PLAN_CHANGE, UPGRADE, FREEZE).',
  })
  requestType!: string;

  @Column({
    name: 'reason',
    type: 'varchar',
    length: 300,
    nullable: true,
    comment: 'Sanitized manager note explaining the requested change.',
  })
  reason!: string | null;

  @Column({
    name: 'requested_by_id',
    type: 'uuid',
    nullable: true,
    comment: 'Logical actor UUID from MASTER_DB JWT (no cross-DB FK, Rule 39B).',
  })
  requestedById!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MembershipChangeRequestStatus,
    enumName: 'mem_chg_req_status_enum',
    default: MembershipChangeRequestStatus.PENDING,
    comment: 'Approval workflow status (PENDING, APPROVED, REJECTED).',
  })
  status!: MembershipChangeRequestStatus;

  @Column({
    name: 'decided_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp when admin approved or rejected the request.',
  })
  decidedAt!: Date | null;
}
