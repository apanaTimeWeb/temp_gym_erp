// RESPONSIBILITY: Regression tests for Unit 32 salary currency propagation, sticky z-index ladder, ConfirmModal z-30/Escape, and BE payload parity.
// DATA FLOW: Controlled BE-shaped staff payload -> StaffTable / ConfirmModal -> assertions -> zero network/DB.

import type { AnchorHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminHrStaffTable from '@/app/frontend_admin/admin_hr/hr_staff_management/components/staff_table/AdminHrStaffManagementStaffTable';
import AdminConfirmModal from '@/app/frontend_admin/admin_hr/hr_staff_management/components/feedback/AdminHrStaffManagementConfirmModal';
import { staffSchema } from '@/app/frontend_admin/admin_hr/hr_staff_management/schemas/AdminHrStaffManagementSchemas';

const { mockVm } = vi.hoisted(() => ({ mockVm: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a> }));
vi.mock('@/app/frontend_admin/admin_hr/hr_staff_management/hooks/useAdminHrStaffManagementViewModel', () => ({ useAdminHrViewModel: () => mockVm() }));

const BE_STAFF = {
  id: '22222222-2222-4222-8222-222222222201',
  employeeId: 'EMP-001',
  name: 'Aarav Sharma',
  email: 'aarav@example.com',
  phone: '9876543210',
  role: 'MANAGER',
  salary: 5000000,
  currency: 'INR',
  status: 'ACTIVE' as const,
  branch: 'Main Branch',
  primaryBranchId: '11111111-1111-4111-8111-111111111101',
  assignedBranches: ['11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111102'],
  gender: 'MALE',
  joinDate: '2026-01-15',
  isActive: true,
  salaryType: 'MONTHLY' as const,
  aadhaar: '••••9012',
  bankAccountNumber: '••••5544',
  upiId: '••••@okhdfc',
  panNumber: '••••234F',
  advanceSalary: 200000,
  currentDue: 50000,
};

describe('Unit 32 salary currency, sticky z-index, ConfirmModal, and BE parity regressions', () => {
  it('validates live BE masked staff payload with currency and uppercase salaryType', () => {
    const parsed = staffSchema.parse(BE_STAFF);
    expect(parsed.currency).toBe('INR');
    expect(parsed.status).toBe('ACTIVE');
    expect(parsed.salaryType).toBe('Monthly');
    expect(parsed.aadhaar).toBe('••••9012');
  });

  it('formats real staff salary currency (not em-dash) and enforces sticky z-10/no-z-10 ladder', () => {
    mockVm.mockReturnValue({
      staff: [BE_STAFF],
      status: 'success',
      debouncedSearch: '',
      currentPage: 1,
      setCurrentPage: vi.fn(),
      totalStaff: 1,
      staffSortKey: 'name',
      staffSortDir: 'asc',
      setStaffSort: vi.fn(),
      openEdit: vi.fn(),
      openProfile: vi.fn(),
      deleteStaff: vi.fn(),
      toggleStaffStatus: vi.fn(),
    });
    const { container } = render(<AdminHrStaffTable />);
    expect(container.textContent).toContain('50,000');
    const firstTh = container.querySelector('thead th');
    const firstTd = container.querySelector('tbody td');
    expect(firstTh?.className).toContain('z-10');
    expect(firstTh?.className).not.toContain('z-20');
    expect(firstTd?.className).not.toContain('z-10');
  });

  it('renders ConfirmModal overlay at z-30 and cancels on Escape', () => {
    const onCancel = vi.fn();
    render(
      <AdminConfirmModal
        isOpen
        title="Delete staff"
        message="Confirm deletion"
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    const overlay = screen.getByTestId('admin_navigation-admin-confirm-modal-overlay');
    const dialog = screen.getByTestId('admin_navigation-admin-confirm-modal-open');
    expect(overlay.className).toContain('z-30');
    expect(overlay.className).not.toContain('z-50');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
