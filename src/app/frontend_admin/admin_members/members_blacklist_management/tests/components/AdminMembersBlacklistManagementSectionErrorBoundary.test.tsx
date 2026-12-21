// RESPONSIBILITY: Verifies section-level error boundary fallback, sanitized logging, and retry recovery.
// DATA FLOW: throwing child → AdminMembersBlacklistManagementSectionErrorBoundary → alert fallback → recovery.

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminMembersBlacklistManagementSectionErrorBoundary from '@/app/frontend_admin/admin_members/members_blacklist_management/components/AdminMembersBlacklistManagementSectionErrorBoundary';
import { configureAdminMonitoringAdapter } from '@/app/frontend_admin/admin_members/members_blacklist_management/utils/AdminMembersBlacklistManagementMonitoring';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

describe('AdminMembersBlacklistManagementSectionErrorBoundary', () => {
  it('renders localized alert fallback with h2, logs sanitized context, and recovers on retry', () => {
    const captureException = vi.fn();
    configureAdminMonitoringAdapter({ captureException });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('private-member-ban-reason');
      return <p>Recovered section</p>;
    }

    render(
      <AdminMembersBlacklistManagementSectionErrorBoundary sectionId="blacklist-table">
        <Bomb />
      </AdminMembersBlacklistManagementSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('admin_members_blacklist_management_links.section_error_title');
    expect(captureException).toHaveBeenCalledWith(expect.objectContaining({
      module: 'blacklist_management:blacklist-table',
    }));
    expect(JSON.stringify(captureException.mock.calls)).not.toContain('private-member-ban-reason');

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'blacklist.table.retry' }));
    expect(screen.getByText('Recovered section')).toBeTruthy();
    spy.mockRestore();
    configureAdminMonitoringAdapter(null);
  });
});
