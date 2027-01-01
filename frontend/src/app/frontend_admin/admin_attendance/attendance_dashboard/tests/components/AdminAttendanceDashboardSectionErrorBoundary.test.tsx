// RESPONSIBILITY: Verifies section-level error boundary isolates child crashes and recovers on Retry.
// DATA FLOW: throwing child → AdminAttendanceDashboardSectionErrorBoundary → alert fallback & reset.

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminAttendanceDashboardSectionErrorBoundary from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/shell/AdminAttendanceDashboardSectionErrorBoundary';

function FaultyChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated chart render failure');
  return <div>Section healthy</div>;
}

describe('AdminAttendanceDashboardSectionErrorBoundary', () => {
  it('isolates render errors without leaking raw error details and recovers on Retry', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <AdminAttendanceDashboardSectionErrorBoundary
        sectionName="trend_chart"
        errorTitle="Section unavailable"
        errorDescription="Other sections remain available."
        retryLabel="Retry"
      >
        <FaultyChild shouldThrow />
      </AdminAttendanceDashboardSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Section unavailable')).toBeInTheDocument();
    expect(screen.queryByText(/Simulated chart render failure/i)).toBeNull();

    rerender(
      <AdminAttendanceDashboardSectionErrorBoundary
        sectionName="trend_chart"
        errorTitle="Section unavailable"
        errorDescription="Other sections remain available."
        retryLabel="Retry"
      >
        <FaultyChild shouldThrow={false} />
      </AdminAttendanceDashboardSectionErrorBoundary>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Section healthy')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
