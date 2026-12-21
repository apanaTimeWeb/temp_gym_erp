// RESPONSIBILITY: Verifies section-level error boundary isolates report render failures and recovers on Retry.
// DATA FLOW: throwing child → AdminAttendanceReportsSectionErrorBoundary → alert fallback & reset.

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminAttendanceReportsSectionErrorBoundary from '@/app/frontend_admin/admin_attendance/attendance_reports/components/shell/AdminAttendanceReportsSectionErrorBoundary';

function FaultyChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated report table crash');
  return <div>Report healthy</div>;
}

describe('AdminAttendanceReportsSectionErrorBoundary', () => {
  it('isolates render errors without leaking raw error text and recovers on Retry', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <AdminAttendanceReportsSectionErrorBoundary
        sectionName="table"
        errorTitle="Section unavailable"
        errorDescription="Other sections remain available."
        retryLabel="Retry"
      >
        <FaultyChild shouldThrow />
      </AdminAttendanceReportsSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Section unavailable')).toBeInTheDocument();
    expect(screen.queryByText(/Simulated report table crash/i)).toBeNull();

    rerender(
      <AdminAttendanceReportsSectionErrorBoundary
        sectionName="table"
        errorTitle="Section unavailable"
        errorDescription="Other sections remain available."
        retryLabel="Retry"
      >
        <FaultyChild shouldThrow={false} />
      </AdminAttendanceReportsSectionErrorBoundary>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Report healthy')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
