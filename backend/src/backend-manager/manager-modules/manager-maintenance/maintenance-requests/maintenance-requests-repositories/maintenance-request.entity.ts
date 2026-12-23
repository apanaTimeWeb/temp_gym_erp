// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.maintenance_requests (Rules 0G, 39A, 58, 95).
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

/** Workflow states for maintenance requests. */
export enum MaintenanceStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

/** Branch equipment and facility maintenance request table. */
@Entity({ name: 'maintenance_requests' })
export class MaintenanceRequestEntity extends BaseBranchEntity {
  @Column({ name: 'equipment_name', type: 'varchar', length: 140 })
  equipmentName!: string;

  @Column({ name: 'issue_summary', type: 'varchar', length: 300 })
  issueSummary!: string;

  @Column({
    name: 'priority',
    type: 'enum',
    enum: MaintenancePriority,
    enumName: 'maint_req_priority_enum',
    default: MaintenancePriority.MEDIUM,
  })
  priority!: MaintenancePriority;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MaintenanceStatus,
    enumName: 'maint_req_status_enum',
    default: MaintenanceStatus.OPEN,
  })
  status!: MaintenanceStatus;
}
