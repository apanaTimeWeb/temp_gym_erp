// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.membership_change_requests (Rules 0G, 39A, 58, 95).
// FLOW: manager-membership-plans/membership-lifecycle -> MembershipChangeRequestEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Approval workflow statuses for subscription change/upgrade/freeze requests. */
export enum MembershipChangeRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

/** Tracks member subscription change requests aligned with manager_membership_lifecycle_change_request.schemas.ts. */
@Entity({ name: 'membership_change_requests' })
export class MembershipChangeRequestEntity extends BaseBranchEntity {
  @Column({ name: 'subscription_id', type: 'uuid' })
  subscriptionId!: string;

  @Column({ name: 'requested_plan_id', type: 'uuid', nullable: true })
  requestedPlanId!: string | null;

  @Column({ name: 'request_type', type: 'varchar', length: 40 })
  requestType!: string;

  @Column({ name: 'reason', type: 'varchar', length: 300, nullable: true })
  reason!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MembershipChangeRequestStatus,
    enumName: 'mem_chg_req_status_enum',
    default: MembershipChangeRequestStatus.PENDING,
  })
  status!: MembershipChangeRequestStatus;

  @Column({ name: 'decided_at', type: 'timestamptz', nullable: true })
  decidedAt!: Date | null;
}
