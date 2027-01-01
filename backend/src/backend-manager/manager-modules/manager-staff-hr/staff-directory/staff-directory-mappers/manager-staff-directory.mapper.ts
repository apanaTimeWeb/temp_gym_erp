// RESPONSIBILITY: Safe SQL -> wire mappers and PII-masked RAG Markdown formatters for staff-directory (Rules 34, 53, 82A, 117).
// FLOW: QueryService/Orchestrator/Controller -> zero raw decrypted Aadhaar/PAN/bank/UPI exposure.

import {
  maskEmailForRag,
  maskPhoneForRag,
  toSalaryTypeWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-domain/manager-staff-directory.domain';

import type {
  StaffAttendanceRawRow,
  StaffAttendanceWire,
  StaffRawRow,
  StaffWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';

function toDateStr(val: Date | string | null | undefined): string {
  if (!val) return '';
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? '' : val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function toIsoTime(val: Date | string | null | undefined): string | undefined {
  if (!val) return undefined;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

function toNonNegInt(val: number | string | null | undefined): number {
  const n = Number(val ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

/** Projects a TENANT_DB.staff row safely (boolean presence flags only for encrypted KYC fields). */
export function toStaffWire(row: StaffRawRow): StaffWire {
  const cycle = row.payment_cycle === 'Bi-Weekly' || row.payment_cycle === 'Weekly' ? row.payment_cycle : 'Monthly';
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role_code,
    salary: toNonNegInt(row.salary_minor),
    branch: row.branch_name ?? 'Current Branch',
    gender: row.gender,
    joinDate: toDateStr(row.joined_date ?? row.created_at),
    isActive: row.status === 'ACTIVE',
    salaryType: toSalaryTypeWire(row.salary_type),
    paymentCycle: cycle,
    currentDue: toNonNegInt(row.current_due_minor),
    advanceSalary: toNonNegInt(row.advance_minor),
    ...(row.address ? { address: row.address } : {}),
    ...(row.department ? { department: row.department } : {}),
    ...(row.bank_name ? { bankName: row.bank_name } : {}),
    ...(row.ifsc_code ? { ifscCode: row.ifsc_code } : {}),
    ...(row.emergency_contact_name ? { emergencyContactName: row.emergency_contact_name } : {}),
    ...(row.emergency_contact_phone ? { emergencyContactPhone: row.emergency_contact_phone } : {}),
    ...(Array.isArray(row.certifications) ? { certifications: row.certifications } : {}),
    hasAadhaar: Boolean(row.has_aadhaar),
    hasPan: Boolean(row.has_pan),
    hasBankAccount: Boolean(row.has_bank_account),
    hasUpiId: Boolean(row.has_upi_id),
  };
}

/** Maps attendance_records row into FE staff attendance history item. */
export function toStaffAttendanceWire(row: StaffAttendanceRawRow): StaffAttendanceWire {
  const checkIn = toIsoTime(row.check_in_at);
  const checkOut = toIsoTime(row.check_out_at);
  return {
    date: toDateStr(row.attendance_date),
    status: row.status,
    ...(checkIn ? { checkIn } : {}),
    ...(checkOut ? { checkOut } : {}),
  };
}

export function mapStaffListToRag(data: { staff: StaffWire[]; total: number }): string {
  const lines = ['# Staff Directory (PII Masked)', '', `Total: ${data.total}`, '', '| Name | Role | Email | Phone | Active | Salary (Minor) |', '|---|---|---|---|---|---:|'];
  for (const s of data.staff) {
    lines.push(`| ${s.name} | ${s.role} | ${maskEmailForRag(s.email)} | ${maskPhoneForRag(s.phone)} | ${s.isActive ? 'Yes' : 'No'} | ${s.salary} |`);
  }
  return lines.join('\n');
}

export function mapStaffDetailToRag(s: StaffWire): string {
  return `# Staff Profile (PII Masked)\n- Name: ${s.name}\n- Role: ${s.role}\n- Email: ${maskEmailForRag(s.email)}\n- Phone: ${maskPhoneForRag(s.phone)}\n- Active: ${s.isActive ? 'Yes' : 'No'}\n- Salary (Minor): ${s.salary}\n- KYC On File: Aadhaar=${s.hasAadhaar ? 'Yes' : 'No'}, PAN=${s.hasPan ? 'Yes' : 'No'}, Bank=${s.hasBankAccount ? 'Yes' : 'No'}`;
}

export function mapStaffAttendanceToRag(data: { history: StaffAttendanceWire[] }): string {
  const lines = ['# Staff Attendance History', '', '| Date | Status | Check In | Check Out |', '|---|---|---|---|'];
  for (const h of data.history) {
    lines.push(`| ${h.date} | ${h.status} | ${h.checkIn ?? '—'} | ${h.checkOut ?? '—'} |`);
  }
  return lines.join('\n');
}
