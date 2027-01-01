'use client';
// RESPONSIBILITY: Generates user-triggered HR exports from query-owned staff data.
/**
 * @description Provides the ManagerStaffPayrollAndAttendanceExportUtils implementation for the hr module.
 * @dependencies Only local module configuration and approved framework primitives.
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
function escapeManagerCsv(value: unknown): string {
  const text = String(value ?? '');
  const spreadsheetSafe = /^[\u0000-\u0020\uFEFF]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${spreadsheetSafe.replace(/"/g, '""')}"`;
}

import { ManagerStaffPayrollAndAttendanceFormatCurrency } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryFormatters';

function formatMajorDecimal(amountMinor: number): string {
  return Number.isFinite(amountMinor) ? (amountMinor / 100).toFixed(2) : '0.00';
}

/** Downloads all staff rows supplied by the owning query workflow as a CSV file (major decimal salary). */
export function downloadManagerStaffPayrollAndAttendanceStaffCsv(
  staff: Array<{ id: string; name: string; email: string; phone: string; role: string; salary: number; branch: string; isActive: boolean }>,
  currencyCode = 'INR',
): void {
  const header = ['ID', 'Name', 'Email', 'Phone', 'Role', `Salary (${currencyCode})`, 'Branch', 'Status'];
  const rows = staff.map((item) => [item.id, item.name, item.email, item.phone, item.role, formatMajorDecimal(item.salary), item.branch, item.isActive ? 'Active' : 'Suspended']);
  const csv = [header, ...rows].map((row) => row.map(escapeManagerCsv).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = 'manager-hr-staff.csv';
  anchor.click();
  URL.revokeObjectURL(href);
}

/** Opens a printable payslip from query-backed payroll data (single minor-to-major conversion). */
export function printManagerStaffPayrollAndAttendancePayslip(
  payroll: { id: string; month: string; amount: number; netPayable: number; paidAmount: number; pendingAmount: number; status: string; deductions: { tds: number; pf: number; esi: number; other: number }; staff?: { name: string; role: string } },
  currencyCode = 'INR',
  locale = 'en-IN',
): void {
  const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
  const fmt = (minor: number) => escapeHtml(ManagerStaffPayrollAndAttendanceFormatCurrency(minor, currencyCode, locale));
  const windowRef = window.open('', '_blank', 'width=800,height=900');
  if (!windowRef) return;
  windowRef.opener = null;
  windowRef.document.write(`<!doctype html><html><head><title>Payslip ${escapeHtml(payroll.id)}</title></head><body><h1>GymSmart Payslip</h1><p><strong>Employee:</strong> ${escapeHtml(payroll.staff?.name ?? payroll.staff?.role ?? payroll.id)}</p><p><strong>Month:</strong> ${escapeHtml(payroll.month)}</p><table><tr><td>Gross</td><td>${fmt(payroll.amount)}</td></tr><tr><td>TDS</td><td>${fmt(payroll.deductions.tds)}</td></tr><tr><td>PF</td><td>${fmt(payroll.deductions.pf)}</td></tr><tr><td>ESI</td><td>${fmt(payroll.deductions.esi)}</td></tr><tr><td>Other</td><td>${fmt(payroll.deductions.other)}</td></tr><tr><td>Net Payable</td><td>${fmt(payroll.netPayable)}</td></tr><tr><td>Paid</td><td>${fmt(payroll.paidAmount)}</td></tr><tr><td>Pending</td><td>${fmt(payroll.pendingAmount)}</td></tr><tr><td>Status</td><td>${escapeHtml(payroll.status)}</td></tr></table><script>window.print();</script></body></html>`);
  windowRef.document.close();
}
