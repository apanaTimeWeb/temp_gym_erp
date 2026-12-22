// RESPONSIBILITY: Verifies AdminProfileOverviewSectionErrorBoundary isolates render failures with localized alert UI and retry recovery.
// DATA FLOW: throwing child → section boundary → monitoring log + alert UI → retry recovery.

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminProfileOverviewSectionErrorBoundary from '@/app/frontend_admin/admin_profile/profile_overview/components/AdminProfileOverviewSectionErrorBoundary';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_profile/profile_overview/utils/AdminProfileOverviewMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

describe('AdminProfileOverviewSectionErrorBoundary', () => {
  it('renders alert fallback with h2 and recovers on retry', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;
    function Flaky() {
      if (shouldThrow) throw new Error('Render boom');
      return <div>Recovered profile section</div>;
    }

    render(
      <AdminProfileOverviewSectionErrorBoundary sectionId="personal-form">
        <Flaky />
      </AdminProfileOverviewSectionErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('profile.section_error_title');
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'profile.admin_profile_main.text_9f5cd8a2e8' }));
    expect(screen.getByText('Recovered profile section')).toBeInTheDocument();
    spy.mockRestore();
  });
});
