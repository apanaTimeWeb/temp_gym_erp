// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.grievances (Rules 0G, 39A, 58, 95).
// FLOW: manager-grievances/grievance-resolution -> GrievanceEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Member grievance workflow statuses. */
export enum GrievanceStatus {
  OPEN = 'OPEN',
  INVESTIGATING = 'INVESTIGATING',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** Branch-scoped member complaint/grievance record. */
@Entity({ name: 'grievances' })
export class GrievanceEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid', nullable: true })
  memberId!: string | null;

  @Column({ name: 'subject', type: 'varchar', length: 160 })
  subject!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: GrievanceStatus,
    enumName: 'grievances_status_enum',
    default: GrievanceStatus.OPEN,
  })
  status!: GrievanceStatus;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt!: Date | null;
}
