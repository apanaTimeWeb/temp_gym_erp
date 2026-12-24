// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.staff with AES-256-GCM PII columns (Rules 0G, 39A, 53, 58, 95, 115).
// FLOW: admin-hr/hr-staff-management -> StaffEntity -> TENANT_DB.staff.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Staff employment status enum (Rule 95). */
export enum StaffStatus {
  ACTIVE = 'ACTIVE',
  ON_LEAVE = 'ON_LEAVE',
  INACTIVE = 'INACTIVE',
  TERMINATED = 'TERMINATED',
}

/** Staff gender enum matching FE contract. */
export enum StaffGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

/** Staff salary basis enum (Rule 95 canonical uppercase). */
export enum StaffSalaryType {
  MONTHLY = 'MONTHLY',
  DAILY = 'DAILY',
}

/** Authoritative tenant staff entity (multi-branch assignments live in branch_staff). */
@Entity({ name: 'staff' })
export class StaffEntity extends BaseTenantEntity {
  @Column({ name: 'primary_branch_id', type: 'uuid', comment: 'Same-DB FK to branches.id.' })
  primaryBranchId!: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true, comment: 'Cross-DB logical ref to MASTER_DB.users.id.' })
  userId!: string | null;

  @Column({ name: 'employee_code', type: 'varchar', length: 32, comment: 'Unique active code per gym.' })
  employeeCode!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 120, comment: 'Staff member display name.' })
  fullName!: string;

  @Column({ name: 'email', type: 'varchar', length: 254, comment: 'Unique normalized lowercase email per gym.' })
  email!: string;

  @Column({ name: 'phone', type: 'varchar', length: 20, comment: '10-digit or E.164 phone.' })
  phone!: string;

  @Column({ name: 'role_code', type: 'varchar', length: 40, comment: 'Staff role code/title.' })
  roleCode!: string;

  @Column({ name: 'designation', type: 'varchar', length: 80, nullable: true, comment: 'Optional designation label.' })
  designation!: string | null;

  @Column({ name: 'gender', type: 'varchar', length: 16, default: StaffGender.MALE, comment: 'MALE|FEMALE|OTHER.' })
  gender!: StaffGender;

  @Column({ name: 'address', type: 'varchar', length: 300, nullable: true, comment: 'Postal street address.' })
  address!: string | null;

  @Column({ name: 'salary_minor', type: 'integer', default: 0, comment: 'Contract salary in minor units (Rule 109).' })
  salaryMinor!: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO-4217 currency code.' })
  currency!: string;

  @Column({ name: 'salary_type', type: 'varchar', length: 20, default: StaffSalaryType.MONTHLY, comment: 'MONTHLY|DAILY.' })
  salaryType!: StaffSalaryType;

  @Column({ name: 'payment_cycle', type: 'varchar', length: 40, nullable: true, comment: 'Optional payroll cycle label.' })
  paymentCycle!: string | null;

  @Column({ name: 'aadhaar_encrypted', type: 'text', nullable: true, comment: 'AES-256-GCM Aadhaar ciphertext.' })
  aadhaarEncrypted!: string | null;

  @Column({ name: 'bank_account_encrypted', type: 'text', nullable: true, comment: 'AES-256-GCM bank account ciphertext.' })
  bankAccountEncrypted!: string | null;

  @Column({ name: 'upi_id_encrypted', type: 'text', nullable: true, comment: 'AES-256-GCM UPI VPA ciphertext.' })
  upiIdEncrypted!: string | null;

  @Column({ name: 'pan_encrypted', type: 'text', nullable: true, comment: 'AES-256-GCM PAN ciphertext.' })
  panEncrypted!: string | null;

  @Column({ name: 'bank_name', type: 'varchar', length: 120, nullable: true, comment: 'Bank institution name.' })
  bankName!: string | null;

  @Column({ name: 'ifsc_code', type: 'varchar', length: 20, nullable: true, comment: 'Bank IFSC code.' })
  ifscCode!: string | null;

  @Column({ name: 'emergency_contact_name', type: 'varchar', length: 120, nullable: true, comment: 'Emergency contact name.' })
  emergencyContactName!: string | null;

  @Column({ name: 'emergency_contact_phone', type: 'varchar', length: 20, nullable: true, comment: 'Emergency contact phone.' })
  emergencyContactPhone!: string | null;

  @Column({ name: 'department', type: 'varchar', length: 80, nullable: true, comment: 'Optional department label.' })
  department!: string | null;

  @Column({ name: 'contract_type', type: 'varchar', length: 60, nullable: true, comment: 'Optional employment contract type.' })
  contractType!: string | null;

  @Column({ name: 'certifications', type: 'jsonb', default: () => "'[]'::jsonb", comment: 'Staff certifications list.' })
  certifications!: string[];

  @Column({ name: 'status', type: 'enum', enum: StaffStatus, enumName: 'staff_status_enum', default: StaffStatus.ACTIVE, comment: 'Employment status.' })
  status!: StaffStatus;

  @Column({ name: 'joined_date', type: 'date', nullable: true, comment: 'Civil ISO joining date (YYYY-MM-DD).' })
  joinedDate!: string | null;

  @Column({ name: 'termination_date', type: 'date', nullable: true, comment: 'Civil ISO termination date if exited.' })
  terminationDate!: string | null;
}
