import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SuperadminAccountSecurityMain } from '@/app/frontend_superadmin/superadmin_account/account_security/components/SuperadminAccountSecurityMain';
import { SUPERADMIN_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_superadmin/superadmin_account/account_security/config/superadmin_account_security.url_config';
import { useSuperadminAccountSecurityPage } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityPage';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; children: string; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityPage',
  () => ({
    useSuperadminAccountSecurityPage: vi.fn(),
  }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_security/components/security_form/SuperadminAccountSecurityForm',
  () => ({
    default: () => <div data-testid="mocked-security-form">Security Form Surface</div>,
  }),
);

describe('SuperadminAccountSecurityMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeleton state while profile is initially loading', () => {
    vi.mocked(useSuperadminAccountSecurityPage).mockReturnValue({
      profile: null,
      profileLoading: true,
      profileError: false,
      refetchProfile: vi.fn(),
      isSavingPassword: false,
      isTogglingTwoFA: false,
      mutatePassword: vi.fn(),
      mutateFactor: vi.fn(),
    });

    render(<SuperadminAccountSecurityMain />);
    expect(screen.getByTestId('superadmin_account_security-loading-state')).toHaveAttribute('aria-busy', 'true');
  });

  it('renders accessible error banner and invokes refetch on retry click', async () => {
    const user = userEvent.setup();
    const refetchProfile = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useSuperadminAccountSecurityPage).mockReturnValue({
      profile: null,
      profileLoading: false,
      profileError: true,
      refetchProfile,
      isSavingPassword: false,
      isTogglingTwoFA: false,
      mutatePassword: vi.fn(),
      mutateFactor: vi.fn(),
    });

    render(<SuperadminAccountSecurityMain />);
    expect(screen.getByRole('alert')).toHaveTextContent('ui.profile_could_not_be_loaded');
    await user.click(screen.getByRole('button', { name: 'ui.retry_profile' }));
    expect(refetchProfile).toHaveBeenCalledTimes(1);
  });

  it('renders heading, Personal Information link, and security form when ready', () => {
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

    render(<SuperadminAccountSecurityMain />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ui.security');
    expect(screen.getByRole('link', { name: 'ui.personal_information' })).toHaveAttribute(
      'href',
      SUPERADMIN_ACCOUNT_SECURITY_ROUTES.PROFILE_OVERVIEW,
    );
    expect(screen.getByTestId('mocked-security-form')).toBeInTheDocument();
  });
});
