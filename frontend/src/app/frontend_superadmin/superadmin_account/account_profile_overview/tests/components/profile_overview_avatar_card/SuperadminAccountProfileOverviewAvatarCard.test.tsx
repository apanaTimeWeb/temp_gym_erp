import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

import SuperadminAccountProfileOverviewAvatarCard from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_avatar_card/SuperadminAccountProfileOverviewAvatarCard';
import enMessages from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/locales/superadmin_account_profile_overview_en.json';

import type { SuperadminAccountProfileData } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview.types';

describe('SuperadminAccountProfileOverviewAvatarCard', () => {
  it('renders initials, 2FA badge text, and en-dash fallback when lastLoginAt is empty', () => {
    const profile: SuperadminAccountProfileData = {
      id: 'sa_1',
      name: 'Satya Nadella',
      email: 'satya@apnatime.com',
      role: 'SUPERADMIN',
      twoFactorEnabled: true,
      lastLoginAt: '',
      createdAt: '2025-01-01T00:00:00.000Z',
    };

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAccountProfileOverviewAvatarCard profile={profile} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('SN')).toBeInTheDocument();
    expect(screen.getByText('Satya Nadella')).toBeInTheDocument();
    expect(screen.getByText('satya@apnatime.com')).toBeInTheDocument();
    expect(screen.getByText('Enabled')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
