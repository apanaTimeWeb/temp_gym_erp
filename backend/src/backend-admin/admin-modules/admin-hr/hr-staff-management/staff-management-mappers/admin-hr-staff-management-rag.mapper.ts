// RESPONSIBILITY: Pure local RAG markdown projections for staff list/detail with strict PII masking (Rule 117).
// FLOW: @RagResponse(mapper) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type { StaffWire } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';

/** Projects paginated staff directory into compact PII-masked Markdown. */
export function mapStaffListToRag(payload: { staff: StaffWire[]; total: number }): string {
  const lines = [`# HR Staff Directory (Total: ${payload.total})`];
  if (payload.staff.length === 0) {
    lines.push('- No staff records match the current filters.');
    return lines.join('\n');
  }
  for (const s of payload.staff) {
    lines.push(
      `- **${s.name}** (${s.employeeId}) | ${s.role} | ${s.branch} | ${s.status} | Salary: ${s.salary} ${s.currency} (minor) | ${maskPhone(s.phone)}`,
    );
  }
  return lines.join('\n');
}

/** Projects single staff detail into concise PII-masked Markdown (zero raw Aadhaar/PAN/bank/UPI). */
export function mapStaffDetailToRag(staff: StaffWire): string {
  return [
    `# Staff Profile — ${staff.name} (${staff.employeeId})`,
    `- **Role**: ${staff.role}`,
    `- **Status**: ${staff.status}`,
    `- **Primary Branch**: ${staff.branch}`,
    `- **Email**: ${maskEmail(staff.email)}`,
    `- **Phone**: ${maskPhone(staff.phone)}`,
    `- **Salary**: ${staff.salary} ${staff.currency} (minor units, ${staff.salaryType})`,
    `- **Joined**: ${staff.joinDate || 'N/A'}`,
    `- **Read-Only Advance / Due**: ${staff.advanceSalary} / ${staff.currentDue} ${staff.currency} (minor)`,
    `- **PII Status**: Aadhaar=${staff.aadhaar ? 'masked' : 'unset'}, Bank=${staff.bankAccountNumber ? 'masked' : 'unset'}, PAN=${staff.panNumber ? 'masked' : 'unset'}`,
  ].join('\n');
}
