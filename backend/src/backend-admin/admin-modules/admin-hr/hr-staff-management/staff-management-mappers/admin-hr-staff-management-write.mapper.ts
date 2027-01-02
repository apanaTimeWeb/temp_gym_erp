// RESPONSIBILITY: Pure write-side mapper building sanitized/AES-encrypted StaffEntity insert & patch payloads (Rules 39B, 46, 53).
// FLOW: Orchestrator -> buildStaffInsertValues / buildStaffUpdatePatch -> WriteRepository.

import { normalizeEmail, normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  normalizeCertifications,
  resolveNextStaffStatus,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-domain/admin-hr-staff-management.domain';
import {
  StaffSalaryType,
  StaffStatus,
  type StaffEntity,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';
import { isMaskedPiiPlaceholder } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-pii.utils';

import type {
  CreateStaffDto,
  UpdateStaffDto,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-write.dto';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const encOpt = (val: string | undefined, enc: (p: string) => string): string | null =>
  val && val.trim().length > 0 ? enc(val.trim()) : null;

const mergeEnc = (incoming: string | undefined, prev: string | null, enc: (p: string) => string): string | null => {
  if (incoming === undefined || isMaskedPiiPlaceholder(incoming.trim())) return prev;
  return incoming.trim().length === 0 ? null : enc(incoming.trim());
};

/** Builds a sanitized, PII-encrypted StaffEntity insert payload. */
export function buildStaffInsertValues(
  dto: CreateStaffDto,
  ctx: { gymId: string; primaryBranchId: string; employeeCode: string; currency: string; joinDate: string; userId?: string | null },
  encrypt: (plain: string) => string,
): QueryDeepPartialEntity<StaffEntity> {
  return {
    gymId: ctx.gymId,
    branchId: ctx.primaryBranchId,
    primaryBranchId: ctx.primaryBranchId,
    userId: ctx.userId ?? null,
    employeeCode: ctx.employeeCode,
    fullName: sanitizePlainText(dto.name),
    email: normalizeEmail(dto.email),
    phone: normalizePhone(dto.phone),
    roleCode: sanitizePlainText(dto.role),
    gender: dto.gender,
    address: dto.address ? sanitizePlainText(dto.address) : null,
    salaryMinor: dto.salary,
    currency: dto.currency ?? ctx.currency,
    salaryType: dto.salaryType ?? StaffSalaryType.MONTHLY,
    paymentCycle: dto.paymentCycle ? sanitizePlainText(dto.paymentCycle) : null,
    aadhaarEncrypted: encOpt(dto.aadhaar, encrypt),
    bankAccountEncrypted: encOpt(dto.bankAccountNumber, encrypt),
    upiIdEncrypted: encOpt(dto.upiId, encrypt),
    panEncrypted: encOpt(dto.panNumber, encrypt),
    bankName: dto.bankName ? sanitizePlainText(dto.bankName) : null,
    ifscCode: dto.ifscCode ? sanitizePlainText(dto.ifscCode).toUpperCase() : null,
    emergencyContactName: dto.emergencyContactName ? sanitizePlainText(dto.emergencyContactName) : null,
    emergencyContactPhone: dto.emergencyContactPhone ? normalizePhone(dto.emergencyContactPhone) : null,
    department: dto.department ? sanitizePlainText(dto.department) : null,
    contractType: dto.contractType ? sanitizePlainText(dto.contractType) : null,
    certifications: normalizeCertifications(dto.certifications),
    status: dto.isActive === false ? StaffStatus.INACTIVE : StaffStatus.ACTIVE,
    joinedDate: ctx.joinDate,
    terminationDate: null,
  };
}

/** Builds a sanitized partial update patch preserving masked PII and ON_LEAVE status. */
export function buildStaffUpdatePatch(
  dto: UpdateStaffDto,
  existing: StaffEntity,
  ctx: { primaryBranchId: string; joinDate?: string; terminationDate?: string },
  encrypt: (plain: string) => string,
): QueryDeepPartialEntity<StaffEntity> {
  return {
    ...(dto.employeeId !== undefined ? { employeeCode: sanitizePlainText(dto.employeeId).toUpperCase() } : {}),
    ...(dto.name !== undefined ? { fullName: sanitizePlainText(dto.name) } : {}),
    ...(dto.email !== undefined ? { email: normalizeEmail(dto.email) } : {}),
    ...(dto.phone !== undefined ? { phone: normalizePhone(dto.phone) } : {}),
    ...(dto.role !== undefined ? { roleCode: sanitizePlainText(dto.role) } : {}),
    ...(dto.gender !== undefined ? { gender: dto.gender } : {}),
    ...(dto.address !== undefined ? { address: sanitizePlainText(dto.address) || null } : {}),
    ...(dto.salary !== undefined ? { salaryMinor: dto.salary } : {}),
    ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
    ...(dto.salaryType !== undefined ? { salaryType: dto.salaryType } : {}),
    ...(dto.paymentCycle !== undefined ? { paymentCycle: sanitizePlainText(dto.paymentCycle) || null } : {}),
    ...(dto.bankName !== undefined ? { bankName: sanitizePlainText(dto.bankName) || null } : {}),
    ...(dto.ifscCode !== undefined ? { ifscCode: sanitizePlainText(dto.ifscCode).toUpperCase() || null } : {}),
    ...(dto.emergencyContactName !== undefined ? { emergencyContactName: sanitizePlainText(dto.emergencyContactName) || null } : {}),
    ...(dto.emergencyContactPhone !== undefined ? { emergencyContactPhone: normalizePhone(dto.emergencyContactPhone) || null } : {}),
    ...(dto.department !== undefined ? { department: sanitizePlainText(dto.department) || null } : {}),
    ...(dto.contractType !== undefined ? { contractType: sanitizePlainText(dto.contractType) || null } : {}),
    ...(dto.certifications !== undefined ? { certifications: normalizeCertifications(dto.certifications) } : {}),
    ...(ctx.joinDate !== undefined ? { joinedDate: ctx.joinDate } : {}),
    ...(ctx.terminationDate !== undefined ? { terminationDate: ctx.terminationDate } : {}),
    primaryBranchId: ctx.primaryBranchId,
    branchId: ctx.primaryBranchId,
    status: resolveNextStaffStatus(existing.status, dto.isActive),
    aadhaarEncrypted: mergeEnc(dto.aadhaar, existing.aadhaarEncrypted, encrypt),
    bankAccountEncrypted: mergeEnc(dto.bankAccountNumber, existing.bankAccountEncrypted, encrypt),
    upiIdEncrypted: mergeEnc(dto.upiId, existing.upiIdEncrypted, encrypt),
    panEncrypted: mergeEnc(dto.panNumber, existing.panEncrypted, encrypt),
  };
}
