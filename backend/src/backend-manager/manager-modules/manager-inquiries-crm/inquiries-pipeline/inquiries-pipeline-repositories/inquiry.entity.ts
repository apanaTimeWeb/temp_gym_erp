// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.inquiries (Rules 0G, 39A, 58, 71, 95).
// FLOW: manager-inquiries-crm/inquiries-pipeline -> InquiryEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Walk-in / CRM lead inquiry pipeline statuses. */
export enum InquiryStatus {
  NEW = 'NEW',
  CONTACTED = 'CONTACTED',
  TRIAL_BOOKED = 'TRIAL_BOOKED',
  CONVERTED = 'CONVERTED',
  LOST = 'LOST',
}

/** Branch-scoped CRM walk-in inquiry record. */
@Entity({ name: 'inquiries' })
export class InquiryEntity extends BaseBranchEntity {
  @Column({ name: 'plan_id', type: 'uuid', nullable: true })
  planId!: string | null;

  @Column({ name: 'full_name', type: 'varchar', length: 120 })
  fullName!: string;

  @Column({ name: 'phone', type: 'varchar', length: 20 })
  phone!: string;

  @Column({ name: 'email', type: 'varchar', length: 254, nullable: true })
  email!: string | null;

  @Column({ name: 'source', type: 'varchar', length: 64, nullable: true })
  source!: string | null;

  @Column({ name: 'follow_up_date', type: 'date', nullable: true })
  followUpDate!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: InquiryStatus,
    enumName: 'inquiries_status_enum',
    default: InquiryStatus.NEW,
  })
  status!: InquiryStatus;
}
