// RESPONSIBILITY: Verifies section-level error boundary fallback, sanitized logging, and retry recovery.
// DATA FLOW: throwing child → AdminMembersDirectorySectionErrorBoundary → alert fallback → recovery.

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminMembersDirectorySectionErrorBoundary from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectorySectionErrorBoundary';
import { configureAdminMonitoringAdapter } from '@/app/frontend_admin/admin_members/members_directory/utils/AdminMembersDirectoryMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

describe('AdminMembersDirectorySectionErrorBoundary', () => {
  it('renders localized alert fallback with h2, logs sanitized context, and recovers on retry', () => {
    const captureException = vi.fn();
    configureAdminMonitoringAdapter({ captureException });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('private-medical-history-secret');
      return <p>Recovered section</p>;
    }

    render(
      <AdminMembersDirectorySectionErrorBoundary sectionId="members-table">
        <Bomb />
      </AdminMembersDirectorySectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('admin_members_directory_ui.section_error_title');
    expect(captureException).toHaveBeenCalledWith(expect.objectContaining({
      module: 'members_directory:members-table',
    }));
    expect(JSON.stringify(captureException.mock.calls)).not.toContain('private-medical-history-secret');

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'members.AdminAuditRepair.retryList' }));
    expect(screen.getByText('Recovered section')).toBeTruthy();
    spy.mockRestore();
    configureAdminMonitoringAdapter(null);
  });
});
