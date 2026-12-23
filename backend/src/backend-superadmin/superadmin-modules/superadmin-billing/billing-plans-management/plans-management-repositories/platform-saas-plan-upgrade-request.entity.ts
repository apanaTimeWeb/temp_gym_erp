// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_saas_plan_upgrade_requests (Rules 39A, 58, 95).
// FLOW: admin-billing initiates / billing-plans-management approves -> MASTER_DB.platform_saas_plan_upgrade_requests.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Lifecycle statuses for tenant SaaS plan upgrade requests. */
export enum SaasPlanUpgradeStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

/** Tracks tenant-initiated requests to move between platform SaaS plans. */
@Entity({ name: 'platform_saas_plan_upgrade_requests' })
export class PlatformSaasPlanUpgradeRequestEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'current_plan_id', type: 'uuid', nullable: true })
  currentPlanId!: string | null;

  @Column({ name: 'requested_plan_id', type: 'uuid' })
  requestedPlanId!: string;

  @Column({ name: 'requested_by_user_id', type: 'uuid', nullable: true })
  requestedByUserId!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: SaasPlanUpgradeStatus,
    enumName: 'plat_saas_upg_status_enum',
    default: SaasPlanUpgradeStatus.PENDING,
  })
  status!: SaasPlanUpgradeStatus;

  @Column({ name: 'note', type: 'varchar', length: 500, nullable: true })
  note!: string | null;

  @Column({ name: 'decided_at', type: 'timestamptz', nullable: true })
  decidedAt!: Date | null;
}
