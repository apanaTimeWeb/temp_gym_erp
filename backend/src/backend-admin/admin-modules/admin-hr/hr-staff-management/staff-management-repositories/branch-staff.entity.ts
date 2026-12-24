// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.branch_staff junction table (Rules 0G, 39A, 58).
// FLOW: admin-hr/hr-staff-management -> BranchStaffEntity (supports multi-branch assignedBranches[]).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Many-to-many assignment binding a staff member to one or more gym branches. */
@Entity({ name: 'branch_staff' })
export class BranchStaffEntity extends BaseBranchEntity {
  @Column({
    name: 'staff_id',
    type: 'uuid',
    comment: 'Same-DB foreign key referencing TENANT_DB.staff.id (ON DELETE RESTRICT).',
  })
  staffId!: string;

  @Column({
    name: 'is_primary',
    type: 'boolean',
    default: false,
    comment: 'True strictly for the staff member primary assigned branch.',
  })
  isPrimary!: boolean;
}
