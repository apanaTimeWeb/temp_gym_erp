// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.staff with AES-256-GCM PII columns (Rules 0G, 39A, 53, 58, 72, 95).
// FLOW: admin-hr/hr-staff-management -> StaffEntity (closes RBG-19 single ownership for admin/manager/trainer).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Staff employment status enum. */
export enum StaffStatus {
  ACTIVE = 'ACTIVE',
  ON_LEAVE = 'ON_LEAVE',
  INACTIVE = 'INACTIVE',
  TERMINATED = 'TERMINATED',
}

/** Authoritative tenant staff entity (multi-branch assignments live in branch_staff). */
@Entity({ name: 'staff' })
export class StaffEntity extends BaseTenantEntity {
  @Column({ name: 'primary_branch_id', type: 'uuid' })
  primaryBranchId!: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId!: string | null;

  @Column({ name: 'employee_code', type: 'varchar', length: 32 })
  employeeCode!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 120 })
  fullName!: string;

  @Column({ name: 'email', type: 'varchar', length: 254 })
  email!: string;

  @Column({ name: 'phone', type: 'varchar', length: 20 })
  phone!: string;

  @Column({ name: 'role_code', type: 'varchar', length: 40 })
  roleCode!: string;

  @Column({ name: 'designation', type: 'varchar', length: 80, nullable: true })
  designation!: string | null;

  @Column({ name: 'salary_minor', type: 'integer', default: 0 })
  salaryMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  currency!: string;

  @Column({ name: 'aadhaar_encrypted', type: 'text', nullable: true })
  aadhaarEncrypted!: string | null;

  @Column({ name: 'bank_account_encrypted', type: 'text', nullable: true })
  bankAccountEncrypted!: string | null;

  @Column({ name: 'upi_id_encrypted', type: 'text', nullable: true })
  upiIdEncrypted!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: StaffStatus,
    enumName: 'staff_status_enum',
    default: StaffStatus.ACTIVE,
  })
  status!: StaffStatus;

  @Column({ name: 'joined_date', type: 'date', nullable: true })
  joinedDate!: string | null;
}
