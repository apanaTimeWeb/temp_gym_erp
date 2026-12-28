// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.maintenance_requests (Rules 0G, 39A, 39B, 58, 95, 109).
// FLOW: manager-maintenance/maintenance-requests -> MaintenanceRequestEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Priority levels for branch equipment/facility maintenance tickets. */
export enum MaintenancePriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

/** Workflow states for maintenance requests (4-way parity with DB enum and frontend values). */
export enum MaintenanceStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

/** Branch equipment and facility maintenance request table. */
@Entity({ name: 'maintenance_requests' })
export class MaintenanceRequestEntity extends BaseBranchEntity {
  @Column({
    name: 'equipment_name',
    type: 'varchar',
    length: 140,
    comment: 'Affected equipment or facility area label (wire field equipment).',
  })
  equipmentName!: string;

  @Column({
    name: 'issue_summary',
    type: 'varchar',
    length: 300,
    comment: 'Concise maintenance issue title/summary (wire field title).',
  })
  issueSummary!: string;

  @Column({
    name: 'priority',
    type: 'enum',
    enum: MaintenancePriority,
    enumName: 'maint_req_priority_enum',
    default: MaintenancePriority.MEDIUM,
    comment: 'Ticket urgency priority enum.',
  })
  priority!: MaintenancePriority;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MaintenanceStatus,
    enumName: 'maint_req_status_enum',
    default: MaintenanceStatus.OPEN,
    comment: 'Current workflow status of the maintenance request.',
  })
  status!: MaintenanceStatus;

  @Column({
    name: 'assigned_vendor',
    type: 'varchar',
    length: 120,
    nullable: true,
    comment: 'Optional external repair vendor assigned to handle the ticket.',
  })
  assignedVendor!: string | null;

  @Column({
    name: 'estimated_cost_minor',
    type: 'bigint',
    nullable: true,
    comment: 'Optional estimated repair cost in integer minor units (Rule 109).',
  })
  estimatedCostMinor!: string | null;

  @Column({
    name: 'currency',
    type: 'char',
    length: 3,
    default: 'INR',
    comment: 'ISO-4217 uppercase 3-letter currency code for estimated_cost_minor (Rule 109).',
  })
  currency!: string;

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
    comment: 'UTC timestamp when the maintenance ticket was resolved.',
  })
  resolvedAt!: Date | null;
}
