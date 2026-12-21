// RESPONSIBILITY: Verifies section-level error boundary fallback, sanitized logging, and retry recovery.
// DATA FLOW: throwing child → AdminHrStaffManagementSectionErrorBoundary → alert fallback → recovery.

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminHrStaffManagementSectionErrorBoundary from '@/app/frontend_admin/admin_hr/hr_staff_management/components/AdminHrStaffManagementSectionErrorBoundary';
import { configureAdminMonitoringAdapter } from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

describe('AdminHrStaffManagementSectionErrorBoundary', () => {
  it('renders localized alert fallback with h2, logs sanitized context, and recovers on retry', () => {
    const captureException = vi.fn();
    configureAdminMonitoringAdapter({ captureException });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('sensitive-aadhaar-leak');
      return <p>Recovered section</p>;
    }

    render(
      <AdminHrStaffManagementSectionErrorBoundary sectionId="staff-table">
        <Bomb />
      </AdminHrStaffManagementSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('admin_hr_staff_management_profile.section_error_title');
    expect(captureException).toHaveBeenCalledWith(expect.objectContaining({
      module: 'hr_staff_management:staff-table',
    }));
    expect(JSON.stringify(captureException.mock.calls)).not.toContain('sensitive-aadhaar-leak');

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'hr.HrError.text_042c862e44' }));
    expect(screen.getByText('Recovered section')).toBeTruthy();
    spy.mockRestore();
    configureAdminMonitoringAdapter(null);
  });
});
