import { render, screen, fireEvent } from '@testing-library/react';
import { expect, vi, beforeEach, describe, it } from 'vitest';

import SuperadminAccountProfileOverviewMain from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_main/SuperadminAccountProfileOverviewMain';
import { useSuperadminAccountProfileOverviewPage } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewPage';
import { resetSuperadminAccountProfileMockState } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/mocks/handlers/SuperadminAccountProfileOverviewMockHandlers';
import SuperadminAccountProfileOverviewHarness from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/tests/harness/SuperadminAccountProfileOverviewHarness';

import type { Mock } from 'vitest';

vi.mock('@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewPage');
vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_avatar_card/SuperadminAccountProfileOverviewAvatarCard',
  () => ({
    default: () => <div data-testid="superadmin_account_profile-superadmin-profile-main-profile-profile-main-control" />,
  }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_personal_form/SuperadminAccountProfileOverviewPersonalForm',
  () => ({
    default: () => <div data-testid="superadmin_account_profile-superadmin-profile-main-profile-main-control-2" />,
  }),
);

beforeEach(() => {
  resetSuperadminAccountProfileMockState();
});

describe('SuperadminAccountProfileOverviewMain', () => {
  const mockUseProfilePage = useSuperadminAccountProfileOverviewPage as Mock;

  beforeEach(() => {
    mockUseProfilePage.mockReturnValue({
      profile: {
        id: '1',
        name: 'Admin',
        email: 'admin@test.com',
        phone: '1234567890',
        role: 'SUPERADMIN',
        twoFactorEnabled: false,
        lastLoginAt: '2024-01-01T00:00:00Z',
        createdAt: '2024-01-01T00:00:00Z',
      },
      profileLoading: false,
      profileError: false,
      refetchProfile: vi.fn(),
      isSavingPersonal: false,
      updatePersonalProfile: vi.fn(),
      requestFullDataExport: vi.fn(),
      isRequestingDataExport: false,
      dataExportCompletionState: 'idle',
    });
  });

  it('renders loading state when profile is loading', () => {
    mockUseProfilePage.mockReturnValue({ profileLoading: true });
    render(<SuperadminAccountProfileOverviewMain />);
    expect(screen.getByTestId('superadmin_account_profile-loading-state')).toBeInTheDocument();
  });

  it('renders a recoverable error state when profile loading failed', () => {
    const refetchProfile = vi.fn();
    mockUseProfilePage.mockReturnValue({ profile: null, profileLoading: false, profileError: true, refetchProfile });
    render(<SuperadminAccountProfileOverviewMain />);
    expect(screen.getByTestId('superadmin_account_profile-error-state')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(refetchProfile).toHaveBeenCalledTimes(1);
  });

  it('renders personal form and avatar card by default', () => {
    render(<SuperadminAccountProfileOverviewMain />);
    expect(screen.getByTestId('superadmin_account_profile-superadmin-profile-main-profile-profile-main-control')).toBeInTheDocument();
    expect(screen.getByTestId('superadmin_account_profile-superadmin-profile-main-profile-main-control-2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /request full data export/i })).toBeInTheDocument();
  });

  it('provides a real sibling route link for independent security workflow', () => {
    render(<SuperadminAccountProfileOverviewMain />);
    expect(screen.getByRole('link', { name: 'Security' })).toHaveAttribute(
      'href',
      '/frontend_superadmin/superadmin_account/account_security',
    );
  });

  it('renders localized Hindi headings and actions through the module harness', () => {
    render(
      <SuperadminAccountProfileOverviewHarness locale="hi">
        <SuperadminAccountProfileOverviewMain />
      </SuperadminAccountProfileOverviewHarness>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'मेरी प्रोफ़ाइल' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'सुरक्षा' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'पूरा डेटा एक्सपोर्ट अनुरोध करें' })).toBeInTheDocument();
  });
});
