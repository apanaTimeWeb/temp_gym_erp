// RESPONSIBILITY: Pure mapper converting raw PostgreSQL staff rows to PII-masked StaffWire DTOs (Rules 35, 39B, 53, 95, 109).
// FLOW: ReadRepository -> mapStaffRowToWire() -> Services/Controllers (zero ciphertext or raw entity leaks).

import {
  formatCivilDate,
  normalizeCertifications,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-domain/admin-hr-staff-management.domain';
import {
  StaffGender,
  StaffSalaryType,
  StaffStatus,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';
import {
  maskTrailingFour,
  maskUpiId,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-pii.utils';

import type {
  RawStaffRow,
  StaffWire,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';

function safeDecryptMask(
  ciphertext: string | null,
  decrypt: (cipher: string) => string,
  masker: (plain: string) => string,
): string | undefined {
  if (!ciphertext || ciphertext.length === 0) {
    return undefined;
  }
  return masker(decrypt(ciphertext));
}

function normalizeGender(raw: string): StaffGender {
  const upper = raw.toUpperCase();
  if (upper === StaffGender.FEMALE) return StaffGender.FEMALE;
  if (upper === StaffGender.OTHER) return StaffGender.OTHER;
  return StaffGender.MALE;
}

function normalizeSalaryType(raw: string): StaffSalaryType {
  return raw.toUpperCase() === StaffSalaryType.DAILY ? StaffSalaryType.DAILY : StaffSalaryType.MONTHLY;
}

/** Maps a single raw TENANT_DB staff row (plus read-only finance sums) into a masked StaffWire DTO. */
export function mapStaffRowToWire(
  row: RawStaffRow,
  decrypt: (cipher: string) => string,
): StaffWire {
  const joinDate = formatCivilDate(row.joined_date) || formatCivilDate(row.created_at);
  const terminationDate = formatCivilDate(row.termination_date);
  const aadhaar = safeDecryptMask(row.aadhaar_encrypted, decrypt, maskTrailingFour);
  const bankAccountNumber = safeDecryptMask(row.bank_account_encrypted, decrypt, maskTrailingFour);
  const upiId = safeDecryptMask(row.upi_id_encrypted, decrypt, maskUpiId);
  const panNumber = safeDecryptMask(row.pan_encrypted, decrypt, maskTrailingFour);

  return {
    id: row.id,
    employeeId: row.employee_code,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role_code,
    salary: Math.max(0, Math.trunc(Number(row.salary_minor ?? 0))),
    currency: row.currency || 'INR',
    branch: row.branch_name,
    primaryBranchId: row.primary_branch_id,
    assignedBranches: Array.isArray(row.assigned_branches)
      ? row.assigned_branches.filter((item): item is string => typeof item === 'string')
      : [row.primary_branch_id],
    gender: normalizeGender(row.gender),
    ...(row.address ? { address: row.address } : {}),
    ...(aadhaar ? { aadhaar } : {}),
    ...(upiId ? { upiId } : {}),
    ...(bankAccountNumber ? { bankAccountNumber } : {}),
    ...(row.bank_name ? { bankName: row.bank_name } : {}),
    ...(row.ifsc_code ? { ifscCode: row.ifsc_code } : {}),
    ...(panNumber ? { panNumber } : {}),
    advanceSalary: Math.max(0, Math.trunc(Number(row.advance_salary_minor ?? 0))),
    currentDue: Math.max(0, Math.trunc(Number(row.current_due_minor ?? 0))),
    joinDate,
    joiningDate: joinDate,
    isActive: row.status === StaffStatus.ACTIVE,
    status: row.status,
    salaryType: normalizeSalaryType(row.salary_type),
    ...(row.payment_cycle ? { paymentCycle: row.payment_cycle } : {}),
    ...(row.emergency_contact_name ? { emergencyContactName: row.emergency_contact_name } : {}),
    ...(row.emergency_contact_phone ? { emergencyContactPhone: row.emergency_contact_phone } : {}),
    ...(row.department ? { department: row.department } : {}),
    certifications: normalizeCertifications(row.certifications),
    ...(row.contract_type ? { contractType: row.contract_type } : {}),
    ...(terminationDate ? { terminationDate } : {}),
  };
}
