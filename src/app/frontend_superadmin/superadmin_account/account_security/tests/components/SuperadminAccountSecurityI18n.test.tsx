import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SuperadminAccountSecurityMain } from '@/app/frontend_superadmin/superadmin_account/account_security/components/SuperadminAccountSecurityMain';
import { useSuperadminAccountSecurityPage } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityPage';
import SuperadminAccountSecurityHarness from '@/app/frontend_superadmin/superadmin_account/account_security/tests/harness/SuperadminAccountSecurityHarness';
import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityPage',
  () => ({
    useSuperadminAccountSecurityPage: vi.fn(),
  }),
);

describe('SuperadminAccountSecurity EN/HI localization', () => {
  it('renders Hindi headings, links, and form actions cleanly through the module harness', () => {
    vi.mocked(useSuperadminAccountSecurityPage).mockReturnValue({
      profile: {
        id: 'sa-1',
        name: 'Aarav Sharma',
        email: 'aarav@gym.test',
        phone: '+919999999999',
        role: 'SUPERADMIN',
        twoFactorEnabled: false,
        lastLoginAt: '2026-01-01T00:00:00.000Z',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
      profileLoading: false,
      profileError: false,
      refetchProfile: vi.fn(),
      isSavingPassword: false,
      isTogglingTwoFA: false,
      mutatePassword: vi.fn(),
      mutateFactor: vi.fn(),
    });

    render(
      <SuperadminAccountSecurityHarness locale="hi">
        <ConfirmProvider>
          <SuperadminAccountSecurityMain />
        </ConfirmProvider>
      </SuperadminAccountSecurityHarness>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'सुरक्षा' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'व्यक्तिगत जानकारी' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'पासवर्ड अपडेट करें' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2FA सक्षम करें' })).toBeInTheDocument();
  });
});
