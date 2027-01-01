// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.grievances (Rules 0G, 39A, 39B, 58, 95).
// FLOW: manager-grievances/grievance-resolution -> GrievanceEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Member grievance workflow statuses (4-way parity with DB enum and frontend values). */
export enum GrievanceStatus {
  OPEN = 'OPEN',
  RESOLVING = 'RESOLVING',
  INVESTIGATING = 'INVESTIGATING',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** Grievance complaint categories (4-way parity with DB enum and frontend values). */
export enum GrievanceCategory {
  HYGIENE = 'HYGIENE',
  STAFF_BEHAVIOUR = 'STAFF_BEHAVIOUR',
  EQUIPMENT = 'EQUIPMENT',
  OTHER = 'OTHER',
}

/** Branch-scoped member complaint/grievance record. */
@Entity({ name: 'grievances' })
export class GrievanceEntity extends BaseBranchEntity {
  @Column({
    name: 'member_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional same-DB FK reference to TENANT_DB.members(id).',
  })
  memberId!: string | null;

  @Column({
    name: 'member_name',
    type: 'varchar',
    length: 120,
    default: '',
    comment: 'Reporting member display name captured at complaint intake (max 120 chars).',
  })
  memberName!: string;

  @Column({
    name: 'category',
    type: 'enum',
    enum: GrievanceCategory,
    enumName: 'grievances_category_enum',
    default: GrievanceCategory.OTHER,
    comment: 'Complaint category enum matching frontend filter/form values (Rule 95).',
  })
  category!: GrievanceCategory;

  @Column({
    name: 'subject',
    type: 'varchar',
    length: 160,
    comment: 'Concise complaint subject line (derived from issue description when omitted).',
  })
  subject!: string;

  @Column({
    name: 'description',
    type: 'text',
    nullable: true,
    comment: 'Full sanitized member issue description (maps to wire field issue).',
  })
  description!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: GrievanceStatus,
    enumName: 'grievances_status_enum',
    default: GrievanceStatus.OPEN,
    comment: 'Current workflow status of the grievance ticket.',
  })
  status!: GrievanceStatus;

  @Column({
    name: 'resolution_note',
    type: 'text',
    nullable: true,
    comment: 'Resolution summary recorded when closing the grievance ticket.',
  })
  resolutionNote!: string | null;

  @Column({
    name: 'resolved_by_id',
    type: 'uuid',
    nullable: true,
    comment: 'Logical actor UUID from MASTER_DB JWT who resolved the ticket (no cross-DB FK, Rule 39B).',
  })
  resolvedById!: string | null;

  @Column({
    name: 'resolved_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp when the grievance ticket was resolved/closed.',
  })
  resolvedAt!: Date | null;
}
